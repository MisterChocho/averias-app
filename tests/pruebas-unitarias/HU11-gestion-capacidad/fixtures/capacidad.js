export const tecnicoRaul = {
  id: "11111111-1111-4111-8111-111111111111",
  nombre: "Raúl Ernesto Paz Domínguez",
  estado: "Activo",
  limite: 2,
  activas: 1,
};

export const tecnicoDiana = {
  id: "22222222-2222-4222-8222-222222222222",
  nombre: "Diana Carolina León Ávila",
  estado: "Activo",
  limite: 3,
  activas: 1,
};

export const tecnicoSupabase = {
  id: tecnicoRaul.id,
  nombre_completo: tecnicoRaul.nombre,
  estado: tecnicoRaul.estado,
  max_ordenes: tecnicoRaul.limite,
};

export function respuestaDisponibles({
  activas = 1,
  maximo = 3,
  puedeAutoasignarse = activas < maximo,
  ordenes = [],
} = {}) {
  return {
    tecnico: {
      id: tecnicoRaul.id,
      nombre_completo: tecnicoRaul.nombre,
      max_ordenes: maximo,
      ordenes_activas: activas,
      puede_autoasignarse: puedeAutoasignarse,
    },
    ordenes,
  };
}
