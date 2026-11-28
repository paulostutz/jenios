// Never expose the fictitious catalog or orders in a Vercel production deployment.
export function pilotoLojasAtivo(env = process.env) {
  return env.VERCEL_ENV === 'preview' && env.JENIOS_LOJAS_PILOTO === 'true';
}

export function pilotoLojasIndisponivel() {
  return Response.json({ erro: 'Consulta indisponível.' }, {
    status: 404, headers: { 'Cache-Control': 'private, no-store' },
  });
}
