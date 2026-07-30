begin;

alter table public.daily_challenges
  drop constraint daily_challenges_seed_valid;

alter table public.daily_challenges
  add constraint daily_challenges_seed_valid
  check (char_length(seed_hash) between 8 and 256);

alter table public.trivia_questions
  drop constraint trivia_questions_choices_count;

alter table public.trivia_questions
  add constraint trivia_questions_choices_count
  check (jsonb_array_length(choices) = 4);

commit;
