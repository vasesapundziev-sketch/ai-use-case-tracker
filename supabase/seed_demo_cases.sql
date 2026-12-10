-- Run after creating and promoting the dedicated demo manager.
-- Restores missing sample cases while preserving any existing review.
with samples(n, title, problem, ai_tool, department, hours) as (
  values
  (1, 'Draft sales proposals', 'Prepare a first draft from a generic proposal brief.', 'ChatGPT', 'Sales', 2.50),
  (2, 'Summarize CRM notes', 'Turn fictional meeting notes into a short summary.', 'Copilot', 'Sales', 1.25),
  (3, 'Prepare objection responses', 'Draft responses for a role-play sales conversation.', 'Claude', 'Sales', 0.75),
  (4, 'Draft follow-up emails', 'Write follow-up templates for example leads.', 'Gemini', 'Sales', 1.00),
  (5, 'Generate headline variants', 'Suggest headlines for a fictional campaign.', 'ChatGPT', 'Marketing', 3.00),
  (6, 'Plan the editorial calendar', 'Turn a sample brief into a weekly content plan.', 'Claude', 'Marketing', 2.00),
  (7, 'Summarize campaign performance', 'Explain trends in sample campaign figures.', 'Gemini', 'Marketing', 1.50),
  (8, 'Review missing test coverage', 'Suggest additional tests for a toy application.', 'Copilot', 'IT', 2.25),
  (9, 'Update the support runbook', 'Organize existing steps for an example support task.', 'Claude', 'IT', 1.75),
  (10, 'Summarize application logs', 'Group recurring messages in generated logs.', 'Other', 'IT', 1.00)
)
insert into public.use_cases (id, user_id, title, problem, ai_tool, department_id, hours_saved_per_week)
select ('08db8d4f-7c95-4f3b-9bbc-' || lpad(samples.n::text, 12, '0'))::uuid,
       manager.id, samples.title, samples.problem, samples.ai_tool, d.id, samples.hours
from samples
join public.departments d on d.name = samples.department
join public.profiles manager on manager.email = 'demo-manager@example.com' and manager.role = 'manager'
on conflict (id) do nothing;
