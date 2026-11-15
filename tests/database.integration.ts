import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import pg from 'pg';
const url = process.env.TEST_DATABASE_URL;
const A = '10000000-0000-4000-8000-000000000001',
  B = '10000000-0000-4000-8000-000000000002',
  F = '10000000-0000-4000-8000-000000000003',
  ADMIN = '10000000-0000-4000-8000-000000000004';
const payload = (extra: Record<string, unknown> = {}) => ({
  key: randomUUID(),
  items: [{ variant: 'bo-034-small', quantity: 1 }],
  method: 'pickup',
  zone: 'buon-ma-thuot',
  payment: 'cod',
  name: 'Khách kiểm thử',
  phone: '0901234567',
  address: 'Nhận tại điểm BMT',
  ...extra,
});
test('PostgreSQL transactional inventory and RLS integration', { skip: !url }, async (t) => {
  const root = new pg.Client({ connectionString: url });
  await root.connect();
  try {
    // This suite intentionally destroys only a disposable database explicitly opted into.
    assert.equal(
      (await root.query('select current_database() as name')).rows[0].name,
      'harvest_test',
      'Use database harvest_test only.',
    );
    await root.query(`drop schema if exists public cascade; drop schema if exists auth cascade; drop schema if exists storage cascade; create schema public; create schema auth; create schema storage;
 do $$begin if not exists(select from pg_roles where rolname='anon') then create role anon nologin; end if; if not exists(select from pg_roles where rolname='authenticated') then create role authenticated nologin; end if; if not exists(select from pg_roles where rolname='service_role') then create role service_role nologin bypassrls; end if; end$$;
 create table auth.users(id uuid primary key,raw_user_meta_data jsonb,email text,email_confirmed_at timestamptz);
 create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
 grant usage on schema public,auth,storage to anon,authenticated,service_role; grant execute on function auth.uid() to anon,authenticated,service_role;
 create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
 create table storage.objects(id uuid default gen_random_uuid(),bucket_id text,name text); alter table storage.objects enable row level security;
 create function storage.foldername(name text) returns text[] language sql as $$select string_to_array(name,'/')$$;
 grant select,insert,update,delete on storage.objects to authenticated; grant select on storage.objects to anon;`);
    await root.query(readFileSync('supabase/migrations/202611150001_core.sql', 'utf8'));
    await root.query(readFileSync('supabase/migrations/202611150002_storage.sql', 'utf8'));
    await root.query(readFileSync('supabase/migrations/202611150003_email.sql', 'utf8'));
    await root.query(readFileSync('supabase/seed.sql', 'utf8'));
    await root.query(
      'grant all on all tables in schema public to service_role; grant usage,select on all sequences in schema public to service_role',
    );
    for (const id of [A, B, F, ADMIN])
      await root.query(
        `insert into auth.users(id,raw_user_meta_data,email,email_confirmed_at) values($1,'{"role":"admin"}','fixture@example.com',now())`,
        [id],
      );
    await root.query(`update profiles set role='farmer' where id=$1;`, [F]);
    await root.query(`update profiles set role='admin' where id=$1`, [ADMIN]);
    await root.query('update farmers set owner_id=$1 where id=$2', [F, 'vuon-nha-lan']);
    async function user<T>(
      id: string | null,
      fn: (db: pg.Client) => Promise<T>,
      role = 'authenticated',
    ) {
      const db = new pg.Client({ connectionString: url });
      await db.connect();
      try {
        await db.query(`set role ${role}`);
        await db.query(`select set_config('request.jwt.claim.sub',$1,false)`, [id ?? '']);
        return await fn(db);
      } finally {
        await db.end();
      }
    }
    const call = (id: string, p: object) =>
      user(
        id,
        async (db) =>
          (await db.query('select checkout($1::jsonb) as result', [JSON.stringify(p)])).rows[0]
            .result,
      );
    const settle = (id: string, tx: string, amount: number, success = true) =>
      user(
        null,
        async (db) =>
          (
            await db.query('select settle_payment($1,$2,$3,$4) as result', [
              id,
              tx,
              amount,
              success,
            ])
          ).rows[0].result,
        'service_role',
      );
    const reset = async () => {
      await root.query('truncate orders cascade; update variants set available=24,reserved=0');
    };
    await t.test(
      'auth metadata cannot grant privilege; direct role/inventory/order writes blocked',
      async () => {
        assert.equal(
          (await root.query('select role from profiles where id=$1', [A])).rows[0].role,
          'customer',
        );
        await assert.rejects(
          user(A, (db) => db.query(`update profiles set role='admin' where id=$1`, [A])),
          /permission denied/,
        );
        await assert.rejects(
          user(A, (db) => db.query('update variants set available=999')),
          /permission denied/,
        );
        await assert.rejects(
          user(A, (db) =>
            db.query(`select admin_manage('inventory','{"id":"bo-034-small","quantity":999}')`),
          ),
          /FORBIDDEN/,
        );
        await assert.rejects(
          user(A, (db) => db.query(`select settle_payment($1,'x',1,true)`, [randomUUID()])),
          /permission denied/,
        );
        await assert.rejects(
          user(A, (db) => db.query('select expire_reservations()')),
          /permission denied/,
        );
        await assert.rejects(
          user(null, (db) => db.query('select checkout($1)', [JSON.stringify(payload())]), 'anon'),
          /permission denied/,
        );
        await assert.rejects(
          user(A, (db) => db.query(`select release_allocation($1,'release')`, [randomUUID()])),
          /permission denied/,
        );
      },
    );
    await t.test(
      'real concurrent buyers compete for the last unit without overselling',
      async () => {
        await reset();
        await root.query(`update variants set available=1 where id='bo-034-small'`);
        const results = await Promise.all(
          Array.from({ length: 12 }, (_, i) => call(i % 2 ? A : B, payload())),
        );
        assert.equal(results.filter((r) => r.id).length, 1);
        assert.equal(results.filter((r) => r.error === 'STOCK_CONFLICT').length, 11);
        for (const r of results.filter((r) => r.error))
          assert.deepEqual([r.items[0].requested, r.items[0].available], [1, 0]);
        assert.equal(
          (await root.query(`select available from variants where id='bo-034-small'`)).rows[0]
            .available,
          0,
        );
        assert.equal(
          (await root.query('select count(*)::int n from stock_movements')).rows[0].n,
          1,
        );
      },
    );
    await t.test(
      'whole-cart conflict and invalid delivery leave no partial allocations',
      async () => {
        await reset();
        await root.query(`update variants set available=0 where id='bo-034-small'`);
        const r = await call(
          A,
          payload({
            items: [
              { variant: 'tieu-den-small', quantity: 2 },
              { variant: 'bo-034-small', quantity: 1 },
            ],
          }),
        );
        assert.equal(r.error, 'STOCK_CONFLICT');
        assert.equal(
          (await root.query(`select available from variants where id='tieu-den-small'`)).rows[0]
            .available,
          24,
        );
        assert.equal((await root.query('select count(*)::int n from orders')).rows[0].n, 0);
        await root.query(`update variants set available=24`);
        await assert.rejects(call(A, payload({ method: 'standard' })), /DELIVERY_NOT_ELIGIBLE/);
        assert.equal(
          (await root.query('select count(*)::int n from stock_movements')).rows[0].n,
          0,
        );
        await assert.rejects(call(A, { ...payload(), items: undefined }), /INVALID_CART/);
      },
    );
    await t.test(
      'concurrent duplicate checkout is idempotent and payload changes rejected',
      async () => {
        await reset();
        const p = payload();
        const results = await Promise.all(Array.from({ length: 8 }, () => call(A, p)));
        assert.equal(new Set(results.map((r) => r.id)).size, 1);
        assert.equal(
          (await root.query(`select available from variants where id='bo-034-small'`)).rows[0]
            .available,
          23,
        );
        await assert.rejects(call(A, { ...p, name: 'Khách khác' }), /IDEMPOTENCY_MISMATCH/);
      },
    );
    await t.test(
      'RLS keeps orders and private inquiries with their authorized participants',
      async () => {
        await reset();
        const o = await call(A, payload());
        assert.equal((await user(B, (db) => db.query('select * from orders'))).rowCount, 0);
        assert.equal((await user(B, (db) => db.query('select * from order_items'))).rowCount, 0);
        await assert.rejects(
          user(B, (db) => db.query('select cancel_order($1)', [o.id])),
          /FORBIDDEN/,
        );
        await user(A, (db) => db.query(`select send_inquiry('bo-034','Cách bảo quản bơ?')`));
        assert.equal((await user(B, (db) => db.query('select * from inquiries'))).rowCount, 0);
        const iq = await user(F, (db) => db.query('select * from inquiries'));
        assert.equal(iq.rowCount, 1);
        await user(F, (db) =>
          db.query(`select reply_inquiry($1,'Để nơi thoáng khi chưa chín.')`, [iq.rows[0].id]),
        );
        await assert.rejects(
          user(B, (db) => db.query(`select reply_inquiry($1,'Trả lời giả')`, [iq.rows[0].id])),
          /FORBIDDEN/,
        );
      },
    );
    await t.test(
      'unapproved drafts cannot publish; only admin can approve and stock starts at zero',
      async () => {
        const d = {
          name: 'Rau mới',
          category: 'Rau củ',
          origin: 'Đà Lạt',
          description: 'Một loại rau minh họa mới',
          price: 50000,
        };
        await assert.rejects(
          user(A, (db) => db.query('select submit_draft($1)', [d])),
          /FORBIDDEN/,
        );
        await user(F, (db) => db.query('select submit_draft($1)', [d]));
        const id = (await root.query('select id from product_drafts limit 1')).rows[0].id;
        await assert.rejects(
          user(F, (db) => db.query(`select admin_manage('approve',$1)`, [{ id }])),
          /FORBIDDEN/,
        );
        await user(ADMIN, (db) => db.query(`select admin_manage('approve',$1)`, [{ id }]));
        assert.equal(
          (await root.query('select available from variants where product_id=$1', ['draft-' + id]))
            .rows[0].available,
          0,
        );
        await root.query(`update products set published=false where id='bo-booth'`);
        assert.equal(
          (await user(null, (db) => db.query(`select * from products where id='bo-booth'`), 'anon'))
            .rowCount,
          0,
        );
      },
    );
    await t.test(
      'Storage isolation: farmer drafts private, public image writes admin-only',
      async () => {
        await user(F, (db) =>
          db.query(`insert into storage.objects(bucket_id,name) values('draft-images',$1)`, [
            F + '/test.jpg',
          ]),
        );
        assert.equal(
          (await user(A, (db) => db.query('select * from storage.objects'))).rowCount,
          0,
        );
        await assert.rejects(
          user(A, (db) =>
            db.query(
              `insert into storage.objects(bucket_id,name) values('product-images','evil.jpg')`,
            ),
          ),
          /row-level security/,
        );
        await assert.rejects(
          user(F, (db) =>
            db.query(`insert into storage.objects(bucket_id,name) values('draft-images',$1)`, [
              A + '/evil.jpg',
            ]),
          ),
          /row-level security/,
        );
      },
    );
    await t.test(
      'online reserves, duplicate callbacks consume once, cancellation restocks once',
      async () => {
        await reset();
        const o = await call(A, payload({ payment: 'online' }));
        assert.equal(o.allocation, 'reserved');
        await assert.rejects(settle(o.id, 'wrong', o.total + 1), /INVALID_PAYMENT/);
        const results = await Promise.all(
          Array.from({ length: 8 }, () => settle(o.id, 'transaction-1', o.total)),
        );
        assert.ok(results.every((r) => r.payment_status === 'paid'));
        assert.deepEqual(
          (await root.query(`select available,reserved from variants where id='bo-034-small'`))
            .rows[0],
          { available: 23, reserved: 0 },
        );
        await user(A, (db) => db.query('select cancel_order($1)', [o.id]));
        await user(A, (db) => db.query('select cancel_order($1)', [o.id]));
        assert.equal(
          (await root.query(`select available from variants where id='bo-034-small'`)).rows[0]
            .available,
          24,
        );
        assert.equal(
          (await root.query(`select count(*)::int n from stock_movements where kind='restock'`))
            .rows[0].n,
          1,
        );
        await assert.rejects(settle(o.id, 'transaction-1', o.total, false), /CALLBACK_MISMATCH/);
      },
    );
    await t.test(
      'failed payment releases once; late success requires refund and never reclaims stock',
      async () => {
        await reset();
        const o = await call(A, payload({ payment: 'online' }));
        await settle(o.id, 'failed-tx', o.total, false);
        await settle(o.id, 'failed-tx', o.total, false);
        const late = await settle(o.id, 'late-tx', o.total, true);
        assert.equal(late.payment_status, 'refund_required');
        assert.equal(late.allocation, 'released');
        assert.equal(
          (await root.query(`select available from variants where id='bo-034-small'`)).rows[0]
            .available,
          24,
        );
      },
    );
    await t.test(
      'expiry/payment race releases once; future reservation payment wins safely',
      async () => {
        await reset();
        const o = await call(A, payload({ payment: 'online' }));
        await root.query(`update orders set expires_at=now()-interval '1 second' where id=$1`, [
          o.id,
        ]);
        await Promise.all([
          settle(o.id, 'expired-tx', o.total),
          user(null, (db) => db.query('select expire_reservations()'), 'service_role'),
        ]);
        const row = (await root.query('select * from orders where id=$1', [o.id])).rows[0];
        assert.equal(row.payment_status, 'refund_required');
        assert.equal(row.allocation, 'released');
        assert.deepEqual(
          (await root.query(`select available,reserved from variants where id='bo-034-small'`))
            .rows[0],
          { available: 24, reserved: 0 },
        );
        assert.equal(
          (await root.query(`select count(*)::int n from stock_movements where kind='release'`))
            .rows[0].n,
          1,
        );
        const fresh = await call(A, payload({ payment: 'online' }));
        await Promise.all([
          settle(fresh.id, 'fresh-tx', fresh.total),
          user(null, (db) => db.query('select expire_reservations()'), 'service_role'),
        ]);
        assert.equal(
          (await root.query('select allocation from orders where id=$1', [fresh.id])).rows[0]
            .allocation,
          'consumed',
        );
      },
    );
    await t.test('admin fulfillment is ordered and cannot ship unpaid reservations', async () => {
      await reset();
      const o = await call(A, payload({ payment: 'online' }));
      await assert.rejects(
        user(ADMIN, (db) =>
          db.query(`select admin_manage('fulfillment',$1)`, [{ id: o.id, status: 'packing' }]),
        ),
        /INVALID_TRANSITION/,
      );
      const cod = await call(A, payload());
      await assert.rejects(
        user(ADMIN, (db) =>
          db.query(`select admin_manage('fulfillment',$1)`, [{ id: cod.id, status: 'completed' }]),
        ),
        /INVALID_TRANSITION/,
      );
      for (const status of ['packing', 'shipped', 'completed'])
        await user(ADMIN, (db) =>
          db.query(`select admin_manage('fulfillment',$1)`, [{ id: cod.id, status }]),
        );
      await assert.rejects(
        user(A, (db) => db.query('select cancel_order($1)', [cod.id])),
        /ALREADY_DISPATCHED/,
      );
      assert.equal(
        (await root.query('select payment_status from orders where id=$1', [cod.id])).rows[0]
          .payment_status,
        'paid',
      );
    });
    await t.test(
      'email outbox is atomic, private, leased and idempotent across retries',
      async () => {
        await reset();
        const p = payload();
        const o = await call(A, p);
        await call(A, p);
        const out = (await root.query('select * from email_outbox')).rows;
        assert.equal(out.length, 1);
        assert.equal(out[0].payload.items.length, 1);
        assert.equal(out[0].recipient, 'fixture@example.com');
        await assert.rejects(
          user(A, (db) => db.query('select recipient from email_outbox')),
          /permission denied/,
        );
        assert.equal(
          (await user(B, (db) => db.query('select order_id,status from email_outbox'))).rowCount,
          0,
        );
        await assert.rejects(
          user(A, (db) => db.query('select claim_order_emails(10)')),
          /permission denied/,
        );
        const claims = await Promise.all([
          user(null, (db) => db.query('select * from claim_order_emails(10)'), 'service_role'),
          user(null, (db) => db.query('select * from claim_order_emails(10)'), 'service_role'),
        ]);
        const jobs = claims.flatMap((r) => r.rows);
        assert.equal(jobs.length, 1);
        const job = jobs[0];
        assert.equal(job.order_id, o.id);
        assert.equal(
          (
            await user(
              null,
              (db) =>
                db.query('select finish_order_email($1,$2,$3) ok', [
                  job.id,
                  randomUUID(),
                  'bad-token',
                ]),
              'service_role',
            )
          ).rows[0].ok,
          false,
        );
        await user(
          null,
          (db) => db.query('select fail_order_email($1,$2,true)', [job.id, job.lease_token]),
          'service_role',
        );
        await root.query('update email_outbox set next_attempt_at=now()');
        const retry = (
          await user(null, (db) => db.query('select * from claim_order_emails(10)'), 'service_role')
        ).rows[0];
        assert.equal(retry.id, job.id);
        assert.equal(retry.attempts, 2);
        assert.deepEqual(retry.payload, job.payload);
        await user(
          null,
          (db) =>
            db.query('select finish_order_email($1,$2,$3)', [
              retry.id,
              retry.lease_token,
              'provider-fixture',
            ]),
          'service_role',
        );
        assert.equal(
          (
            await user(
              null,
              (db) => db.query('select * from claim_order_emails(10)'),
              'service_role',
            )
          ).rowCount,
          0,
        );
        assert.equal((await root.query('select status from email_outbox')).rows[0].status, 'sent');
        const next = await call(A, payload());
        await root.query(
          "update email_outbox set status='retry',first_attempt_at=now()-interval '24 hours' where order_id=$1",
          [next.id],
        );
        assert.equal(
          (
            await user(
              null,
              (db) => db.query('select * from claim_order_emails(10)'),
              'service_role',
            )
          ).rowCount,
          0,
        );
        assert.equal(
          (await root.query('select status from email_outbox where order_id=$1', [next.id])).rows[0]
            .status,
          'review',
        );
      },
    );
  } finally {
    await root.end();
  }
});
