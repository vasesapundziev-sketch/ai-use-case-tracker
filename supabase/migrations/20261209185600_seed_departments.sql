insert into public.departments (name)
values ('Sales'), ('Marketing'), ('IT')
on conflict (name) do nothing;
