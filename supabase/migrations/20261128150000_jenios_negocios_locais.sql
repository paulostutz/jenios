BEGIN;
CREATE SCHEMA IF NOT EXISTS jenios_local_private;
REVOKE ALL ON SCHEMA jenios_local_private FROM PUBLIC, anon, authenticated, service_role;
CREATE TABLE jenios_local_private.listings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  nome text NOT NULL CHECK (char_length(nome) BETWEEN 2 AND 100),
  cidade text NOT NULL CHECK (char_length(cidade) BETWEEN 2 AND 80),
  uf text NOT NULL CHECK (uf IN ('AC','AL','AP','AM','BA','CE','DF','ES','GO','MA','MT','MS','MG','PA','PB','PR','PE','PI','RJ','RN','RS','RO','RR','SC','SP','SE','TO')),
  categoria text NOT NULL CHECK (categoria IN ('alimentacao','beleza-saude','comercio','construcao-reparos','educacao','pet','servicos-profissionais','tecnologia','turismo','transporte','outros')),
  tipo text NOT NULL CHECK (tipo IN ('produtos','servicos','ambos')),
  descricao text NOT NULL CHECK (char_length(descricao) BETWEEN 2 AND 400),
  contato text NOT NULL CHECK (char_length(contato) BETWEEN 12 AND 300 AND contato ~ '^https://[A-Za-z0-9]([A-Za-z0-9.-]*[A-Za-z0-9])?[.][A-Za-z]{2,63}([/?#][^[:space:]\\]*)?$' AND contato !~* '^https://[^/?#]*[.](localhost|local|internal|invalid|test|example)([/?#]|$)'),
  consented_at timestamptz NOT NULL,
  status text NOT NULL DEFAULT 'pendente' CHECK (status IN ('pendente','aprovado','rejeitado','revogado')),
  submitted_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE jenios_local_private.moderation (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  listing_id uuid NOT NULL REFERENCES jenios_local_private.listings(id) ON DELETE CASCADE,
  actor_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  previous_status text NOT NULL,
  next_status text NOT NULL,
  recorded_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE jenios_local_private.listings ENABLE ROW LEVEL SECURITY;
ALTER TABLE jenios_local_private.moderation ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON ALL TABLES IN SCHEMA jenios_local_private FROM PUBLIC, anon, authenticated, service_role;
CREATE INDEX ON jenios_local_private.listings (owner_id,submitted_at DESC,id);
CREATE INDEX ON jenios_local_private.listings (submitted_at DESC,id) WHERE status='aprovado';

CREATE FUNCTION public.jenios_local_list(p_cidade text DEFAULT NULL,p_uf text DEFAULT NULL,p_categoria text DEFAULT NULL)
RETURNS TABLE(id uuid,nome text,cidade text,uf text,categoria text,tipo text,descricao text,contato text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $$
 SELECT l.id,l.nome,l.cidade,l.uf,l.categoria,l.tipo,l.descricao,l.contato
 FROM jenios_local_private.listings l
 WHERE l.status='aprovado' AND (p_cidade IS NULL OR (length(p_cidade)<=80 AND lower(l.cidade)=lower(p_cidade)))
   AND (p_uf IS NULL OR (length(p_uf)=2 AND l.uf=p_uf))
   AND (p_categoria IS NULL OR (length(p_categoria)<=50 AND lower(l.categoria)=lower(p_categoria)))
 ORDER BY l.submitted_at DESC,l.id LIMIT 50
$$;
REVOKE ALL ON FUNCTION public.jenios_local_list(text,text,text) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.jenios_local_list(text,text,text) TO anon,authenticated;

CREATE FUNCTION public.jenios_local_mine()
RETURNS TABLE(id uuid,nome text,cidade text,uf text,categoria text,tipo text,descricao text,contato text,status text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $$
 SELECT l.id,l.nome,l.cidade,l.uf,l.categoria,l.tipo,l.descricao,l.contato,l.status
 FROM jenios_local_private.listings l
 WHERE l.owner_id=auth.uid() AND coalesce(auth.jwt()->>'is_anonymous','false')='false'
 ORDER BY l.submitted_at DESC,l.id LIMIT 50
$$;
REVOKE ALL ON FUNCTION public.jenios_local_mine() FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.jenios_local_mine() TO authenticated;

CREATE FUNCTION public.jenios_local_submit(p_nome text,p_cidade text,p_uf text,p_categoria text,p_tipo text,p_descricao text,p_contato text,p_publicar_contato boolean)
RETURNS TABLE(id uuid,status text)
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
BEGIN
 IF auth.uid() IS NULL OR coalesce(auth.jwt()->>'is_anonymous','false')<>'false' THEN
  RAISE EXCEPTION USING ERRCODE='42501',MESSAGE='Sessão necessária';
 END IF;
 IF p_publicar_contato IS DISTINCT FROM true OR concat(p_nome,p_cidade,p_categoria,p_tipo,p_descricao,p_contato) ~ '[[:cntrl:]]' THEN
  RAISE EXCEPTION USING ERRCODE='22023',MESSAGE='Cadastro inválido';
 END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended(auth.uid()::text, 9154));
 IF (SELECT count(*) FROM jenios_local_private.listings l WHERE l.owner_id=auth.uid() AND l.submitted_at>now()-interval '24 hours')>=5 THEN
  RAISE EXCEPTION USING ERRCODE='54000',MESSAGE='Limite diário atingido';
 END IF;
 RETURN QUERY INSERT INTO jenios_local_private.listings AS l
   (owner_id,nome,cidade,uf,categoria,tipo,descricao,contato,consented_at)
 VALUES (auth.uid(),btrim(p_nome),btrim(p_cidade),p_uf,btrim(p_categoria),btrim(p_tipo),btrim(p_descricao),p_contato,now())
 RETURNING l.id,l.status;
END;
$$;
REVOKE ALL ON FUNCTION public.jenios_local_submit(text,text,text,text,text,text,text,boolean) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.jenios_local_submit(text,text,text,text,text,text,text,boolean) TO authenticated;

CREATE FUNCTION public.jenios_local_pending()
RETURNS TABLE(id uuid,nome text,cidade text,uf text,categoria text,tipo text,descricao text,contato text,status text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $$
 SELECT l.id,l.nome,l.cidade,l.uf,l.categoria,l.tipo,l.descricao,l.contato,l.status
 FROM jenios_local_private.listings l WHERE l.status IN ('pendente','aprovado')
 ORDER BY (l.status='pendente') DESC,l.submitted_at,l.id LIMIT 50
$$;
REVOKE ALL ON FUNCTION public.jenios_local_pending() FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.jenios_local_pending() TO service_role;

CREATE FUNCTION public.jenios_local_moderate(p_id uuid,p_actor uuid,p_status text)
RETURNS TABLE(id uuid,status text)
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE old_status text;
BEGIN
 SELECT l.status INTO old_status FROM jenios_local_private.listings l WHERE l.id=p_id FOR UPDATE;
 IF old_status IS NULL THEN RETURN; END IF;
 IF NOT ((old_status='pendente' AND p_status IN ('aprovado','rejeitado')) OR (old_status='aprovado' AND p_status='revogado')) THEN
  RAISE EXCEPTION USING ERRCODE='22023',MESSAGE='Transição inválida';
 END IF;
 INSERT INTO jenios_local_private.moderation(listing_id,actor_id,previous_status,next_status)
 VALUES(p_id,p_actor,old_status,p_status);
 RETURN QUERY UPDATE jenios_local_private.listings AS l SET status=p_status WHERE l.id=p_id RETURNING l.id,l.status;
END;
$$;
REVOKE ALL ON FUNCTION public.jenios_local_moderate(uuid,uuid,text) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.jenios_local_moderate(uuid,uuid,text) TO service_role;
COMMIT;
