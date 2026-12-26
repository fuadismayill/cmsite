create or replace function public.answer_form(target uuid, nonce uuid, answers jsonb, submitter uuid)
returns void
language plpgsql
security definer
set search_path=''
as $$
declare
 f public.cm_forms; q jsonb; raw jsonb; value int; points int; sub text;
 cells jsonb:='{}'; answered jsonb:='{}'; sums jsonb:='{}'; idx int;
begin
 select * into f from public.cm_forms where id=target for update;
 if not found or not exists(
   select from public.psystat_accounts
   where user_id=f.owner_id and is_active and (f.patient_id is null or role='admin')
 ) or (
   f.patient_id is not null and not exists(
     select from public.portal_patients where id=f.patient_id and account_id=submitter
   )
 ) then raise exception 'Unavailable'; end if;
 if exists(select from private.form_receipts r where r.form_id=target and r.nonce=$2) then return; end if;
 if f.closed or f.received>=f.capacity or f.deadline<=clock_timestamp() then raise exception 'Closed'; end if;
 if answers is null or jsonb_typeof(answers)<>'object' or length(answers::text)>100000 then raise exception 'Invalid'; end if;
 for q in select * from jsonb_array_elements(f.questions) loop
   if coalesce(q->>'when','')<>'' and (answered->>(q->>'when')) is distinct from (q->>'equals') then continue; end if;
   raw:=answers->(q->>'key');
   if raw is null then raise exception 'Missing'; end if;
   if q->>'kind'='text' then
     if jsonb_typeof(raw)<>'string' or length(trim(raw#>>'{}')) not between 1 and 2000 then raise exception 'Invalid text'; end if;
   else
     if jsonb_typeof(raw)<>'number' or raw::text !~ '^[0-9]{1,2}$' then raise exception 'Invalid option'; end if;
     value:=raw::text::int;
     if value not between 1 and jsonb_array_length(q->'options') then raise exception 'Range'; end if;
     if q->>'kind'='scale' then
       points:=case when (q->>'reverse')::boolean then jsonb_array_length(q->'options')+1-value else value end;
       foreach sub in array array['Total',q->>'group'] loop
         if sub<>'' then sums:=sums||jsonb_build_object(sub,coalesce((sums->>sub)::int,0)+points); end if;
       end loop;
     end if;
   end if;
   answered:=answered||jsonb_build_object(q->>'key',raw);
   cells:=cells||jsonb_build_object(q->>'field',raw);
 end loop;
 for sub in select jsonb_object_keys(sums) loop
   cells:=cells||jsonb_build_object(f.scores->>sub,sums->sub);
 end loop;
 if exists(select from jsonb_object_keys(cells) k where not exists(select from public.variables where dataset_id=f.dataset_id and id=k::uuid))
 then raise exception 'Schema changed'; end if;
 select coalesce(max(row_index),0)+1 into idx from public.rows where dataset_id=f.dataset_id;
 if idx>10000 then raise exception 'Full'; end if;
 insert into public.rows(user_id,dataset_id,row_index,cells) values(f.owner_id,f.dataset_id,idx,cells);
 insert into private.form_receipts values(target,nonce);
 update public.cm_forms set received=received+1 where id=target;
end;
$$;

revoke all on function public.answer_form(uuid,uuid,jsonb) from public, anon, authenticated;
grant execute on function public.answer_form(uuid,uuid,jsonb) to service_role;
revoke all on function public.answer_form(uuid,uuid,jsonb,uuid) from public, anon, authenticated;
grant execute on function public.answer_form(uuid,uuid,jsonb,uuid) to service_role;
