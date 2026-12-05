-- Run this in Supabase SQL Editor after registering your admin user
-- Replace the email with your registered account email:
UPDATE public.users
SET role = 'Admin'
WHERE email = 'admin@yourschool.edu';
