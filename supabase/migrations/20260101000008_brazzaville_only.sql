-- Lancement pilote : Brazzaville uniquement. Additif et réversible (is_active), aucune suppression.
update public.zones set is_active = false where city = 'Pointe-Noire';
update public.faqs set is_published = false where question ilike '%abonnement payant%' and answer ilike '%badge%';
update public.faqs set answer = replace(replace(answer, 'Brazzaville et Pointe-Noire', 'Brazzaville'), 'Brazzaville, Pointe-Noire et bientôt ailleurs', 'Brazzaville') where answer ilike '%Pointe-Noire%';
