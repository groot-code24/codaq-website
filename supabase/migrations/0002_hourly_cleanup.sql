-- Runs the clean-up every hour, so old IP hashes go even when nobody signs up.
create extension if not exists pg_cron;
select cron.schedule('codaq-waitlist-cleanup', '7 * * * *', 'select public.waitlist_cleanup()');
