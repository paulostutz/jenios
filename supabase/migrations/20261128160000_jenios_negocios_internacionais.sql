BEGIN;
ALTER TABLE jenios_local_private.listings
 ADD COLUMN pais text NOT NULL DEFAULT 'BR',
 ADD COLUMN regiao text,
 ALTER COLUMN uf DROP NOT NULL,
 ADD CONSTRAINT jenios_local_scope CHECK (
  pais=ANY(string_to_array('AD AE AF AG AI AL AM AO AQ AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BV BW BY BZ CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GS GT GU GW GY HK HM HN HR HT HU ID IE IL IM IN IO IQ IR IS IT JE JM JO JP KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT MU MV MW MX MY MZ NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA RE RO RS RU RW SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV SX SY SZ TC TD TF TG TH TJ TK TL TM TN TO TR TT TV TW TZ UA UG UM US UY UZ VA VC VE VG VI VN VU WF WS YE YT ZA ZM ZW',' ')) AND
  ((pais='BR' AND uf IS NOT NULL AND regiao IS NULL) OR
   (pais<>'BR' AND uf IS NULL AND (regiao IS NULL OR (char_length(regiao) BETWEEN 2 AND 80 AND regiao !~ '[[:cntrl:]]'))))
 );
CREATE INDEX ON jenios_local_private.listings (pais,submitted_at DESC,id) WHERE status='aprovado';

CREATE FUNCTION public.jenios_local_list_v2(p_escopo text,p_pais text,p_cidade text,p_uf text,p_categoria text)
RETURNS TABLE(id uuid,nome text,cidade text,uf text,pais text,regiao text,categoria text,tipo text,descricao text,contato text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $$
 SELECT l.id,l.nome,l.cidade,l.uf,l.pais,l.regiao,l.categoria,l.tipo,l.descricao,l.contato
 FROM jenios_local_private.listings l
 WHERE l.status='aprovado'
   AND ((p_escopo='brasil' AND l.pais='BR') OR (p_escopo='internacional' AND l.pais<>'BR'))
   AND (p_pais IS NULL OR (length(p_pais)=2 AND l.pais=p_pais))
   AND (p_cidade IS NULL OR (length(p_cidade)<=80 AND lower(l.cidade)=lower(p_cidade)))
   AND (p_uf IS NULL OR (length(p_uf)=2 AND l.uf=p_uf))
   AND (p_categoria IS NULL OR (length(p_categoria)<=50 AND l.categoria=p_categoria))
 ORDER BY l.submitted_at DESC,l.id LIMIT 50
$$;
REVOKE ALL ON FUNCTION public.jenios_local_list_v2(text,text,text,text,text) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.jenios_local_list_v2(text,text,text,text,text) TO anon,authenticated;

CREATE FUNCTION public.jenios_local_submit_v2(p_nome text,p_cidade text,p_uf text,p_pais text,p_regiao text,p_categoria text,p_tipo text,p_descricao text,p_contato text,p_publicar_contato boolean)
RETURNS TABLE(id uuid,status text)
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
BEGIN
 IF auth.uid() IS NULL OR coalesce(auth.jwt()->>'is_anonymous','false')<>'false' THEN
  RAISE EXCEPTION USING ERRCODE='42501',MESSAGE='Sessão necessária';
 END IF;
 IF p_publicar_contato IS DISTINCT FROM true OR concat(p_nome,p_cidade,p_uf,p_pais,p_regiao,p_categoria,p_tipo,p_descricao,p_contato) ~ '[[:cntrl:]]' THEN
  RAISE EXCEPTION USING ERRCODE='22023',MESSAGE='Cadastro inválido';
 END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended(auth.uid()::text,9154));
 IF (SELECT count(*) FROM jenios_local_private.listings l WHERE l.owner_id=auth.uid() AND l.submitted_at>now()-interval '24 hours')>=5 THEN
  RAISE EXCEPTION USING ERRCODE='54000',MESSAGE='Limite diário atingido';
 END IF;
 RETURN QUERY INSERT INTO jenios_local_private.listings AS l
  (owner_id,nome,cidade,uf,pais,regiao,categoria,tipo,descricao,contato,consented_at)
 VALUES(auth.uid(),btrim(p_nome),btrim(p_cidade),p_uf,p_pais,nullif(btrim(p_regiao),''),btrim(p_categoria),btrim(p_tipo),btrim(p_descricao),p_contato,now())
 RETURNING l.id,l.status;
END;
$$;
REVOKE ALL ON FUNCTION public.jenios_local_submit_v2(text,text,text,text,text,text,text,text,text,boolean) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.jenios_local_submit_v2(text,text,text,text,text,text,text,text,text,boolean) TO authenticated;

CREATE FUNCTION public.jenios_local_pending_v2()
RETURNS TABLE(id uuid,nome text,cidade text,uf text,pais text,regiao text,categoria text,tipo text,descricao text,contato text,status text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $$
 SELECT l.id,l.nome,l.cidade,l.uf,l.pais,l.regiao,l.categoria,l.tipo,l.descricao,l.contato,l.status
 FROM jenios_local_private.listings l WHERE l.status IN ('pendente','aprovado')
 ORDER BY (l.status='pendente') DESC,l.submitted_at,l.id LIMIT 50
$$;
REVOKE ALL ON FUNCTION public.jenios_local_pending_v2() FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.jenios_local_pending_v2() TO service_role;

CREATE FUNCTION public.jenios_local_mine_v2()
RETURNS TABLE(id uuid,nome text,cidade text,uf text,pais text,regiao text,categoria text,tipo text,descricao text,contato text,status text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $$
 SELECT l.id,l.nome,l.cidade,l.uf,l.pais,l.regiao,l.categoria,l.tipo,l.descricao,l.contato,l.status
 FROM jenios_local_private.listings l
 WHERE l.owner_id=auth.uid() AND coalesce(auth.jwt()->>'is_anonymous','false')='false'
 ORDER BY l.submitted_at DESC,l.id LIMIT 50
$$;
REVOKE ALL ON FUNCTION public.jenios_local_mine_v2() FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.jenios_local_mine_v2() TO authenticated;
COMMIT;
