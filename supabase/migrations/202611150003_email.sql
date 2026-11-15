-- Transactional email outbox. No SMTP passwords, tokens or provider keys in PostgreSQL.
create table public.email_outbox (
 id uuid primary key default gen_random_uuid(), order_id uuid not null unique references orders,
 recipient text not null, payload jsonb not null,
 status text not null default 'pending' check(status in ('pending','sending','retry','sent','review')),
 attempts int not null default 0, first_attempt_at timestamptz, next_attempt_at timestamptz not null default now(),
 lease_token uuid, lease_until timestamptz, provider_id text, sent_at timestamptz, created_at timestamptz not null default now()
);
alter table email_outbox enable row level security;
revoke all on email_outbox from public,anon,authenticated,service_role;
grant select(order_id,status,sent_at) on email_outbox to authenticated;
create policy email_status_read on email_outbox for select to authenticated using(exists(select 1 from orders o where o.id=order_id and (o.buyer_id=auth.uid() or has_role('admin'))));
create index email_due on email_outbox(next_attempt_at) where status in ('pending','retry','sending');
create function public.queue_order_confirmation() returns trigger language plpgsql security definer set search_path=public,pg_temp as $$
declare target text; snapshot jsonb;
begin
 select email into target from auth.users where id=new.buyer_id and email_confirmed_at is not null;
 if target is null then return new; end if;
 select jsonb_build_object('orderId',new.id,'name',new.customer->>'name','total',new.total,'fee',new.delivery_fee,'items',coalesce(jsonb_agg(jsonb_build_object('name',i.name,'label',i.label,'quantity',i.quantity,'price',i.price) order by i.variant_id),'[]'::jsonb)) into snapshot from order_items i where i.order_id=new.id;
 insert into email_outbox(order_id,recipient,payload) values(new.id,target,snapshot) on conflict(order_id) do nothing;
 return new;
end$$;
-- Deferred until the transaction ends so line snapshots have already been inserted.
create constraint trigger accepted_order_email after insert on orders deferrable initially deferred for each row execute function queue_order_confirmation();
create function public.claim_order_emails(batch_size int default 10) returns setof email_outbox language plpgsql security definer set search_path=public,pg_temp as $$begin
 -- Provider deduplication retention is 24h. Never automatically retry beyond 23h.
 update email_outbox set status='review',lease_token=null,lease_until=null where status in ('retry','sending') and first_attempt_at<=clock_timestamp()-interval '23 hours';
 return query with picked as (
   select id from email_outbox where ((status in ('pending','retry') and next_attempt_at<=clock_timestamp()) or (status='sending' and lease_until<clock_timestamp())) and attempts<8 order by created_at,id for update skip locked limit greatest(1,least(batch_size,25))
 ) update email_outbox e set status='sending',attempts=e.attempts+1,first_attempt_at=coalesce(e.first_attempt_at,clock_timestamp()),lease_token=gen_random_uuid(),lease_until=clock_timestamp()+interval '5 minutes' from picked where e.id=picked.id returning e.*;
end$$;
create function public.finish_order_email(eid uuid,lease uuid,pid text) returns boolean language plpgsql security definer set search_path=public,pg_temp as $$begin
 if pid is null or length(pid) not between 1 and 200 then raise exception 'INVALID_PROVIDER_ID'; end if;
 update email_outbox set status='sent',provider_id=pid,sent_at=clock_timestamp(),lease_token=null,lease_until=null where id=eid and lease_token=lease and status='sending';
 return found;
end$$;
create function public.fail_order_email(eid uuid,lease uuid,retryable boolean) returns void language plpgsql security definer set search_path=public,pg_temp as $$begin
 update email_outbox set status=case when retryable and attempts<8 and first_attempt_at>clock_timestamp()-interval '23 hours' then 'retry' else 'review' end,next_attempt_at=clock_timestamp()+make_interval(secs=>least(3600,30*(2^least(attempts,7))::int)),lease_token=null,lease_until=null where id=eid and lease_token=lease and status='sending';
end$$;
revoke execute on function queue_order_confirmation(),claim_order_emails(int),finish_order_email(uuid,uuid,text),fail_order_email(uuid,uuid,boolean) from public,anon,authenticated;
grant execute on function claim_order_emails(int),finish_order_email(uuid,uuid,text),fail_order_email(uuid,uuid,boolean) to service_role;
