-- All privileged mutations use narrow functions; no client-writable role column.
create extension if not exists pgcrypto;
revoke create on schema public from public,anon,authenticated;
create table public.profiles (id uuid primary key references auth.users on delete cascade, role text not null default 'customer' check(role in ('customer','farmer','admin')));
create function public.bootstrap_profile() returns trigger language plpgsql security definer set search_path=public,pg_temp as $$begin insert into profiles(id) values(new.id); return new; end$$;
create trigger new_auth_user after insert on auth.users for each row execute function public.bootstrap_profile();
insert into profiles(id) select id from auth.users on conflict(id) do nothing;
create function public.has_role(wanted text) returns boolean language sql stable security definer set search_path=public,pg_temp as $$ select exists(select 1 from profiles where id=auth.uid() and role=wanted) $$;
create table public.farmers(id text primary key, owner_id uuid unique references profiles, name text not null, person text not null, location text not null, story text not null, crops text not null);
create table public.products(id text primary key, farmer_id text not null references farmers, name text not null, category text not null check(category in ('Bơ','Sầu riêng','Chuối','Cà phê','Rau củ','Hồ tiêu')), origin text not null, image text not null, note text not null, description text not null, perishable boolean not null, published boolean not null default false);
create table public.variants(id text primary key, product_id text not null references products, label text not null, grams int not null check(grams>0), price int not null check(price>0), available int not null default 0 check(available>=0), reserved int not null default 0 check(reserved>=0));
create table public.product_drafts(id uuid primary key default gen_random_uuid(), farmer_id text not null references farmers, author uuid not null references profiles, payload jsonb not null, status text not null default 'pending' check(status in ('pending','approved','rejected')), reviewed_by uuid references profiles, created_at timestamptz not null default now());
create table public.inquiries(id uuid primary key default gen_random_uuid(), product_id text not null references products, buyer_id uuid not null references profiles, message text not null check(length(message) between 5 and 2000), reply text check(length(reply)<=2000), created_at timestamptz not null default now());
create table public.delivery_rules(id text primary key check(id in ('pickup','standard','express')), base int not null check(base>=0), per_kg int not null check(per_kg>=0), max_grams int not null check(max_grams>0), zones text[] not null, perishable boolean not null, cod boolean not null);
insert into delivery_rules values ('pickup',0,0,50000,array['buon-ma-thuot','dak-lak','nationwide'],true,true),('standard',25000,3000,20000,array['buon-ma-thuot','dak-lak','nationwide'],false,true),('express',20000,2000,10000,array['buon-ma-thuot'],true,false);
create table public.orders(id uuid primary key default gen_random_uuid(), buyer_id uuid not null references profiles, request_key uuid not null, request_hash text not null, payment_method text not null check(payment_method in ('cod','online')), payment_status text not null check(payment_status in ('unpaid','pending','paid','failed','expired','refund_required')), fulfillment_status text not null default 'new' check(fulfillment_status in ('new','packing','shipped','completed','cancelled')), allocation text not null check(allocation in ('reserved','consumed','released','restocked')), subtotal int not null, delivery_fee int not null, total int not null, delivery_method text not null references delivery_rules, zone text not null, customer jsonb not null, expires_at timestamptz, created_at timestamptz not null default now(), unique(buyer_id,request_key));
create table public.order_items(order_id uuid not null references orders, variant_id text not null references variants, name text not null, label text not null, quantity int not null check(quantity>0), price int not null check(price>0), primary key(order_id,variant_id));
create table public.stock_movements(id bigint generated always as identity primary key, order_id uuid references orders, variant_id text not null references variants, kind text not null, quantity int not null, actor uuid, created_at timestamptz not null default now(), unique(order_id,variant_id,kind));
create table public.payment_events(transaction_id text primary key, order_id uuid not null references orders, amount int not null, success boolean not null, created_at timestamptz not null default now());
create index orders_expiring on orders(expires_at) where allocation='reserved';
create index inquiries_buyer on inquiries(buyer_id);
create index products_farmer on products(farmer_id);
create index order_items_variant on order_items(variant_id);

-- RLS, including on tables whose writes are exclusively via functions.
alter table profiles enable row level security;
alter table farmers enable row level security;
alter table products enable row level security;
alter table variants enable row level security;
alter table product_drafts enable row level security;
alter table inquiries enable row level security;
alter table delivery_rules enable row level security;
alter table orders enable row level security;
alter table order_items enable row level security;
alter table stock_movements enable row level security;
alter table payment_events enable row level security;
create policy profiles_read on profiles for select to authenticated using(id=auth.uid() or has_role('admin'));
create policy farmers_read on farmers for select using(true);
create policy products_read on products for select using(published or has_role('admin') or exists(select 1 from farmers f where f.id=farmer_id and f.owner_id=auth.uid()));
create policy variants_read on variants for select using(exists(select 1 from products p where p.id=product_id and p.published) or has_role('admin'));
create policy drafts_read on product_drafts for select to authenticated using(author=auth.uid() or has_role('admin'));
create policy inquiries_read on inquiries for select to authenticated using(buyer_id=auth.uid() or has_role('admin') or exists(select 1 from products p join farmers f on f.id=p.farmer_id where p.id=product_id and f.owner_id=auth.uid()));
create policy rules_read on delivery_rules for select using(true);
create policy orders_read on orders for select to authenticated using(buyer_id=auth.uid() or has_role('admin'));
create policy items_read on order_items for select to authenticated using(exists(select 1 from orders o where o.id=order_id and (o.buyer_id=auth.uid() or has_role('admin'))));
create policy movements_read on stock_movements for select to authenticated using(has_role('admin'));
create policy payments_read on payment_events for select to authenticated using(has_role('admin'));
-- Explicit privileges prevent Supabase defaults from opening write paths.
revoke all on profiles,farmers,products,variants,product_drafts,inquiries,delivery_rules,orders,order_items,stock_movements,payment_events from anon,authenticated;
grant select on farmers,products,variants,delivery_rules to anon,authenticated;
grant select on profiles,product_drafts,inquiries,orders,order_items,stock_movements,payment_events to authenticated;

create function public.checkout(payload jsonb) returns jsonb language plpgsql security definer set search_path=public,pg_temp as $$
declare uid uuid:=auth.uid(); prior orders; oid uuid; item record; r delivery_rules; n int; grams_total int:=0; subtotal_total int:=0; fee int; fresh boolean:=false; problems jsonb:='[]'; fingerprint text:=encode(sha256(convert_to(payload::text,'UTF8')),'hex');
begin
 if uid is null then raise exception 'AUTH_REQUIRED'; end if;
 if coalesce(jsonb_typeof(payload->'items'),'null')<>'array' or jsonb_array_length(payload->'items') not between 1 and 24 then raise exception 'INVALID_CART'; end if;
 if payload->>'payment' not in ('cod','online') or payload->>'method' not in ('pickup','standard','express') then raise exception 'INVALID_METHOD'; end if;
 if length(payload->>'address') not between 8 and 500 or length(payload->>'name') not between 2 and 100 or (payload->>'phone') !~ '^(0|\+84)[0-9]{9,10}$' then raise exception 'INVALID_CUSTOMER'; end if;
 if payload->>'address' is null or payload->>'name' is null or payload->>'phone' is null or payload->>'payment' is null or payload->>'method' is null then raise exception 'INVALID_INPUT'; end if;
 perform pg_advisory_xact_lock(hashtextextended(uid::text || (payload->>'key'),0));
 select * into prior from orders where buyer_id=uid and request_key=(payload->>'key')::uuid;
 if found then
   if prior.request_hash<>fingerprint then raise exception 'IDEMPOTENCY_MISMATCH'; end if;
   return to_jsonb(prior);
 end if;
 -- Reject duplicate variants and malformed quantities before touching stock.
 if exists(select 1 from jsonb_array_elements(payload->'items') x group by x->>'variant' having count(*)>1) then raise exception 'DUPLICATE_VARIANT'; end if;
 for item in select x->>'variant' as id,(x->>'quantity')::int as qty from jsonb_array_elements(payload->'items') x order by x->>'variant' loop
   if item.qty is null or item.qty not between 1 and 50 or not exists(select 1 from variants v join products p on p.id=v.product_id where v.id=item.id and p.published) then raise exception 'INVALID_ITEM'; end if;
 end loop;
 -- Deterministic ordering prevents deadlocks between multi-item carts.
 perform 1 from variants where id in(select x->>'variant' from jsonb_array_elements(payload->'items') x) order by id for update;
 for item in select v.*,p.name,p.perishable,(x->>'quantity')::int as qty from jsonb_array_elements(payload->'items') x join variants v on v.id=x->>'variant' join products p on p.id=v.product_id loop
   if item.available<item.qty then problems:=problems||jsonb_build_object('variant',item.id,'name',item.name,'requested',item.qty,'available',item.available); end if;
   grams_total:=grams_total+item.grams*item.qty; subtotal_total:=subtotal_total+item.price*item.qty; fresh:=fresh or item.perishable;
 end loop;
 if jsonb_array_length(problems)>0 then return jsonb_build_object('error','STOCK_CONFLICT','items',problems); end if;
 select * into r from delivery_rules where id=payload->>'method' for share;
 if not found or not coalesce((payload->>'zone')=any(r.zones),false) or grams_total>r.max_grams or (fresh and not r.perishable) or (payload->>'payment'='cod' and not r.cod) then raise exception 'DELIVERY_NOT_ELIGIBLE'; end if;
 fee:=r.base+greatest(0,ceil(grams_total/1000.0)::int-1)*r.per_kg;
 insert into orders(buyer_id,request_key,request_hash,payment_method,payment_status,allocation,subtotal,delivery_fee,total,delivery_method,zone,customer,expires_at)
 values(uid,(payload->>'key')::uuid,fingerprint,payload->>'payment',case when payload->>'payment'='cod' then 'unpaid' else 'pending' end,case when payload->>'payment'='cod' then 'consumed' else 'reserved' end,subtotal_total,fee,subtotal_total+fee,payload->>'method',payload->>'zone',jsonb_build_object('name',payload->>'name','phone',payload->>'phone','address',payload->>'address'),case when payload->>'payment'='online' then clock_timestamp()+interval '15 minutes' end) returning id into oid;
 for item in select v.*,p.name,(x->>'quantity')::int as qty from jsonb_array_elements(payload->'items') x join variants v on v.id=x->>'variant' join products p on p.id=v.product_id loop
   update variants set available=available-item.qty,reserved=reserved+case when payload->>'payment'='online' then item.qty else 0 end where id=item.id;
   insert into order_items values(oid,item.id,item.name,item.label,item.qty,item.price);
   insert into stock_movements(order_id,variant_id,kind,quantity,actor) values(oid,item.id,case when payload->>'payment'='online' then 'reserve' else 'allocate' end,item.qty,uid);
 end loop;
 return (select to_jsonb(o) from orders o where o.id=oid);
end$$;

-- Internal transition: callers must hold the order lock; not exposed to clients.
create function public.release_allocation(oid uuid, movement text) returns void language plpgsql security definer set search_path=public,pg_temp as $$
declare o orders; i record;
begin
 select * into o from orders where id=oid for update;
 if o.allocation not in ('reserved','consumed') then return; end if;
 perform 1 from variants where id in(select variant_id from order_items where order_id=oid) order by id for update;
 for i in select * from order_items where order_id=oid loop
   update variants set available=available+i.quantity,reserved=reserved-case when o.allocation='reserved' then i.quantity else 0 end where id=i.variant_id;
   insert into stock_movements(order_id,variant_id,kind,quantity,actor) values(oid,i.variant_id,movement,i.quantity,auth.uid());
 end loop;
 update orders set allocation=case when o.allocation='reserved' then 'released' else 'restocked' end where id=oid;
end$$;

create function public.settle_payment(oid uuid,transaction text,paid_amount int,succeeded boolean) returns jsonb language plpgsql security definer set search_path=public,pg_temp as $$
declare o orders; event payment_events; i record;
begin
 select * into o from orders where id=oid for update;
 if not found or o.payment_method<>'online' then raise exception 'ORDER_NOT_FOUND'; end if;
 if paid_amount<>o.total or transaction is null or length(transaction) not between 1 and 100 then raise exception 'INVALID_PAYMENT'; end if;
 select * into event from payment_events where transaction_id=transaction;
 if found then
   if event.order_id<>oid or event.amount<>paid_amount or event.success<>succeeded then raise exception 'CALLBACK_MISMATCH'; end if;
   return to_jsonb(o);
 end if;
 insert into payment_events values(transaction,oid,paid_amount,succeeded,now());
 if o.payment_status in ('paid','refund_required') then return to_jsonb(o); end if;
 if succeeded and o.allocation='reserved' and o.expires_at>clock_timestamp() and o.fulfillment_status<>'cancelled' then
   perform 1 from variants where id in(select variant_id from order_items where order_id=oid) order by id for update;
   for i in select * from order_items where order_id=oid loop
     update variants set reserved=reserved-i.quantity where id=i.variant_id;
     insert into stock_movements(order_id,variant_id,kind,quantity) values(oid,i.variant_id,'consume',i.quantity);
   end loop;
   update orders set payment_status='paid',allocation='consumed' where id=oid;
 else
   if o.allocation='reserved' then perform release_allocation(oid,'release'); end if;
   update orders set payment_status=case when succeeded then 'refund_required' when o.payment_status='expired' then 'expired' else 'failed' end,fulfillment_status='cancelled' where id=oid;
 end if;
 return (select to_jsonb(x) from orders x where id=oid);
end$$;

create function public.expire_reservations() returns int language plpgsql security definer set search_path=public,pg_temp as $$
declare o record; n int:=0;
begin
 for o in select id from orders where allocation='reserved' and expires_at<=clock_timestamp() order by id for update skip locked loop
   perform release_allocation(o.id,'release');
   update orders set payment_status='expired',fulfillment_status='cancelled' where id=o.id;
   n:=n+1;
 end loop;
 return n;
end$$;

create function public.cancel_order(oid uuid) returns void language plpgsql security definer set search_path=public,pg_temp as $$
declare o orders;
begin
 select * into o from orders where id=oid for update;
 if not found or auth.uid() is null or (o.buyer_id<>auth.uid() and not has_role('admin')) then raise exception 'FORBIDDEN'; end if;
 if o.fulfillment_status='cancelled' then return; end if;
 if o.fulfillment_status not in ('new','packing') then raise exception 'ALREADY_DISPATCHED'; end if;
 perform release_allocation(oid,case when o.allocation='reserved' then 'release' else 'restock' end);
 update orders set fulfillment_status='cancelled',payment_status=case when payment_status='paid' then 'refund_required' when payment_status='pending' then 'failed' else payment_status end where id=oid;
end$$;

create function public.admin_manage(action text,payload jsonb) returns void language plpgsql security definer set search_path=public,pg_temp as $$
declare d product_drafts; old_stock int; o orders; next_state text;
begin
 if not has_role('admin') then raise exception 'FORBIDDEN'; end if;
 if action='inventory' then
   select available into old_stock from variants where id=payload->>'id' for update;
   if not found or (payload->>'quantity')::int<0 then raise exception 'INVALID_INVENTORY'; end if;
   update variants set available=(payload->>'quantity')::int where id=payload->>'id';
   insert into stock_movements(variant_id,kind,quantity,actor) values(payload->>'id','adjustment',(payload->>'quantity')::int-old_stock,auth.uid());
 elsif action='product' then
   update products set published=(payload->>'published')::boolean where id=payload->>'id';
 elsif action='details' then
   if coalesce(length(payload->>'name'),0) not between 3 and 100 or coalesce(length(payload->>'description'),0) not between 10 and 2000 then raise exception 'INVALID_PRODUCT'; end if;
   update products set name=payload->>'name',description=payload->>'description' where id=payload->>'id';
 elsif action='price' then
   if payload->>'price' is null or (payload->>'price')::int not between 1000 and 10000000 then raise exception 'INVALID_PRICE'; end if;
   update variants set price=(payload->>'price')::int where id=payload->>'id';
 elsif action='fulfillment' then
   select * into o from orders where id=(admin_manage.payload->>'id')::uuid for update;
   next_state:=payload->>'status';
   if not found or o.allocation<>'consumed' or o.payment_status not in ('paid','unpaid') or not ((o.fulfillment_status='new' and next_state='packing') or (o.fulfillment_status='packing' and next_state='shipped') or (o.fulfillment_status='shipped' and next_state='completed')) then raise exception 'INVALID_TRANSITION'; end if;
   update orders set fulfillment_status=next_state,payment_status=case when next_state='completed' and payment_method='cod' then 'paid' else payment_status end where id=o.id;
 elsif action in ('approve','reject') then
   select * into d from product_drafts where id=(admin_manage.payload->>'id')::uuid for update;
   if not found or d.status<>'pending' then raise exception 'DRAFT_NOT_PENDING'; end if;
   if action='approve' then
     insert into products(id,farmer_id,name,category,origin,image,note,description,perishable,published) values('draft-'||d.id::text,d.farmer_id,d.payload->>'name',d.payload->>'category',d.payload->>'origin',coalesce(payload->>'image','/images/vegetables.jpg'),'Sản phẩm nhà vườn',d.payload->>'description',(d.payload->>'category') not in ('Cà phê','Hồ tiêu'),true);
     insert into variants(id,product_id,label,grams,price,available) values('draft-'||d.id::text||'-small','draft-'||d.id::text,'1 kg',1000,(d.payload->>'price')::int,0);
   end if;
   update product_drafts set status=case when action='approve' then 'approved' else 'rejected' end,reviewed_by=auth.uid() where id=d.id;
 else raise exception 'INVALID_ACTION'; end if;
end$$;

create function public.submit_draft(payload jsonb) returns void language plpgsql security definer set search_path=public,pg_temp as $$
declare fid text;
begin
 if not has_role('farmer') then raise exception 'FORBIDDEN'; end if;
 select id into fid from farmers where owner_id=auth.uid();
 if fid is null or coalesce(length(payload->>'name'),0) not between 3 and 100 or coalesce(length(payload->>'description'),0) not between 10 and 2000 or coalesce(length(payload->>'origin'),0) not between 3 and 100 or (payload->>'price')::int not between 1000 and 10000000 or payload->>'price' is null or coalesce(payload->>'category','') not in ('Bơ','Sầu riêng','Chuối','Cà phê','Rau củ','Hồ tiêu') then raise exception 'INVALID_DRAFT'; end if;
 if payload ? 'image' and split_part(payload->>'image','/',1)<>auth.uid()::text then raise exception 'INVALID_IMAGE_OWNER'; end if;
 insert into product_drafts(farmer_id,author,payload) values(fid,auth.uid(),payload);
end$$;
create function public.send_inquiry(pid text,body text) returns void language plpgsql security definer set search_path=public,pg_temp as $$begin
 if auth.uid() is null or not exists(select 1 from products where id=pid and published) then raise exception 'FORBIDDEN'; end if;
 insert into inquiries(product_id,buyer_id,message) values(pid,auth.uid(),body);
end$$;
create function public.reply_inquiry(iid uuid,body text) returns void language plpgsql security definer set search_path=public,pg_temp as $$begin
 if not exists(select 1 from inquiries i join products p on p.id=i.product_id join farmers f on f.id=p.farmer_id where i.id=iid and f.owner_id=auth.uid()) and not has_role('admin') then raise exception 'FORBIDDEN'; end if;
 update inquiries set reply=body where id=iid;
end$$;
-- Revoke PUBLIC execute on every function, including internal helper and trigger.
revoke execute on function bootstrap_profile(),has_role(text),checkout(jsonb),release_allocation(uuid,text),settle_payment(uuid,text,int,boolean),expire_reservations(),cancel_order(uuid),admin_manage(text,jsonb),submit_draft(jsonb),send_inquiry(text,text),reply_inquiry(uuid,text) from public,anon,authenticated;
grant execute on function has_role(text) to anon,authenticated;
grant execute on function checkout(jsonb),cancel_order(uuid),admin_manage(text,jsonb),submit_draft(jsonb),send_inquiry(text,text),reply_inquiry(uuid,text) to authenticated;
grant execute on function settle_payment(uuid,text,int,boolean),expire_reservations() to service_role;
grant select on orders to service_role;
