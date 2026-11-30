// Doble de prueba de Supabase: reemplaza la base de datos real.
// - falso.tabla("ordenes", {data, error})  -> respuesta de cualquier consulta .from("ordenes")...
//   (si pasas un arreglo de respuestas, se entregan una por llamada; la última se repite)
// - falso.rpc("registrar_orden", {data, error}) -> respuesta de supabase.rpc("registrar_orden", ...)
// - falso.llamadas  -> registro de lo que se pidió (para comprobar filtros y parámetros)
function siguiente(cola) {
  if (!Array.isArray(cola)) return cola;
  return cola.length > 1 ? cola.shift() : cola[0];
}

export const falso = {
  tablas: {},
  rpcs: {},
  llamadas: [],
  usuario: null,
  subida: { error: null },
  subidas: [],
  reset() {
    this.subida = { error: null };
    this.subidas = [];
    this.tablas = {};
    this.rpcs = {};
    this.llamadas = [];
    this.usuario = { id: "usuario-1", email: "usuario@orsted.pe" };
  },
  tabla(nombre, respuesta) { this.tablas[nombre] = respuesta; },
  rpc(nombre, respuesta) { this.rpcs[nombre] = respuesta; },
  llamadasA(nombre) { return this.llamadas.filter((l) => l.destino === nombre); },
};

function cadena(destino, respuesta) {
  const pasos = [];
  const proxy = new Proxy({}, {
    get(_o, prop) {
      if (prop === "then") return (res, rej) => Promise.resolve(respuesta).then(res, rej);
      return (...args) => { pasos.push([prop, args]); falso.llamadas.at(-1).pasos = pasos; return proxy; };
    },
  });
  return proxy;
}

export const clienteFalso = {
  from(tabla) {
    falso.llamadas.push({ tipo: "from", destino: tabla });
    return cadena(tabla, siguiente(falso.tablas[tabla]) ?? { data: [], error: null });
  },
  rpc(nombre, args) {
    const llamada = { tipo: "rpc", destino: nombre, args, pasos: [] };
    falso.llamadas.push(llamada);
    // la respuesta se entrega al esperar el resultado (await); .range(desde, hasta) solo se registra
    const consulta = {
      range(desde, hasta) { llamada.pasos.push(["range", [desde, hasta]]); return consulta; },
      then(res, rej) {
        return Promise.resolve(siguiente(falso.rpcs[nombre]) ?? { data: null, error: null }).then(res, rej);
      },
    };
    return consulta;
  },
  storage: {
    from: (bucket) => ({
      upload: async (ruta) => { falso.subidas.push({ bucket, ruta }); return falso.subida; },
      remove: async (rutas) => { falso.llamadas.push({ tipo: "storage", destino: "remove", args: rutas }); return { error: null }; },
    }),
  },
  auth: {
    signOut: async () => { falso.llamadas.push({ tipo: "auth", destino: "signOut" }); return { error: null }; },
    getUser: async () => ({ data: { user: falso.usuario }, error: null }),
  },
};
