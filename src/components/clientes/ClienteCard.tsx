type ClienteSummary = {
  id: string;
  nombre: string;
  tipo: string;
  cedula: string | null;
  rnc: string | null;
  telefono: string | null;
  email: string | null;
  direccion: string | null;
  notas: string | null;
  propietario: { id: string; nombre: string } | null;
  inquilino: { id: string; nombre: string } | null;
  _count: { casos: number; honorarios: number };
  casos: Array<{ id: string; numero: string; titulo: string; estado: string }>;
};

export function ClienteCard({ cliente }: { cliente: ClienteSummary }) {
  return (
    <div className="space-y-5 rounded-xl border border-gray-200 bg-white p-5">
      <div className="flex flex-col gap-1">
        <h2 className="text-xl font-bold text-gray-900">{cliente.nombre}</h2>
        <p className="text-sm text-gray-500">{cliente.tipo}</p>
      </div>

      <dl className="grid gap-4 text-sm md:grid-cols-2">
        <div>
          <dt className="font-medium text-gray-700">Cédula</dt>
          <dd className="text-gray-600">{cliente.cedula ?? "—"}</dd>
        </div>
        <div>
          <dt className="font-medium text-gray-700">RNC</dt>
          <dd className="text-gray-600">{cliente.rnc ?? "—"}</dd>
        </div>
        <div>
          <dt className="font-medium text-gray-700">Teléfono</dt>
          <dd className="text-gray-600">{cliente.telefono ?? "—"}</dd>
        </div>
        <div>
          <dt className="font-medium text-gray-700">Email</dt>
          <dd className="text-gray-600">{cliente.email ?? "—"}</dd>
        </div>
        <div className="md:col-span-2">
          <dt className="font-medium text-gray-700">Dirección</dt>
          <dd className="text-gray-600">{cliente.direccion ?? "—"}</dd>
        </div>
        <div className="md:col-span-2">
          <dt className="font-medium text-gray-700">Notas</dt>
          <dd className="text-gray-600">{cliente.notas ?? "—"}</dd>
        </div>
      </dl>

      <div className="grid gap-3 md:grid-cols-2">
        <div className="rounded-lg border border-gray-200 p-3">
          <p className="text-xs uppercase text-gray-500">Relación propietario</p>
          <p className="mt-1 text-sm font-medium text-gray-900">{cliente.propietario?.nombre ?? "Sin vincular"}</p>
        </div>
        <div className="rounded-lg border border-gray-200 p-3">
          <p className="text-xs uppercase text-gray-500">Relación inquilino</p>
          <p className="mt-1 text-sm font-medium text-gray-900">{cliente.inquilino?.nombre ?? "Sin vincular"}</p>
        </div>
      </div>

      <div className="grid gap-3 md:grid-cols-2">
        <div className="rounded-lg bg-gray-50 p-3">
          <p className="text-xs uppercase text-gray-500">Casos</p>
          <p className="text-lg font-semibold text-gray-900">{cliente._count.casos}</p>
        </div>
        <div className="rounded-lg bg-gray-50 p-3">
          <p className="text-xs uppercase text-gray-500">Honorarios</p>
          <p className="text-lg font-semibold text-gray-900">{cliente._count.honorarios}</p>
        </div>
      </div>

      {cliente.casos.length > 0 ? (
        <div>
          <p className="mb-2 text-sm font-semibold text-gray-900">Últimos casos</p>
          <ul className="space-y-2">
            {cliente.casos.map((caso) => (
              <li key={caso.id} className="rounded-lg border border-gray-200 px-3 py-2">
                <p className="text-sm font-medium text-gray-900">{caso.numero} · {caso.titulo}</p>
                <p className="text-xs text-gray-500">Estado: {caso.estado}</p>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
