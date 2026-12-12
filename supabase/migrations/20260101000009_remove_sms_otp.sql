-- CONGO CONNECT — Migration 9 : suppression de l'exigence « téléphone vérifié par OTP SMS »
-- La vérification d'identité (niveau B) repose désormais uniquement sur le contrôle manuel d'une pièce d'identité.
-- Non destructive : redéfinit deux fonctions (retire un contrôle) et met à jour un texte de FAQ.

do $$
declare d text; f text;
begin
  foreach f in array array['_set_trust', 'admin_review_verification'] loop
    -- retrouve la fonction par son nom (schéma public) et réécrit sa définition sans le contrôle OTP
    for d in select pg_get_functiondef(p.oid) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
             where n.nspname = 'public' and p.proname = f
    loop
      d := regexp_replace(d, 'if v_phone is null then raise exception [^;]*;\s*end if;', 'null;', 'g');
      execute d;
    end loop;
  end loop;
end $$;

update public.faqs
   set answer = replace(answer, 'téléphone contrôlé par code OTP et pièce d''identité', 'pièce d''identité')
 where answer like '%code OTP%';
