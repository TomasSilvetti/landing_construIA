import { z } from "zod";

/** Datos que se piden para agendar una demo. */
export const esquemaDemo = z.object({
  empresa: z.string().trim().min(2, "Poné el nombre de la empresa"),
  contacto: z.string().trim().min(2, "Poné tu nombre"),
  telefono: z
    .string()
    .trim()
    .min(8, "El teléfono es muy corto")
    .regex(/^[\d\s()+-]+$/, "Solo números, espacios y + ( ) -"),
  email: z.string().trim().email("Revisá el email"),
  mensaje: z.string().trim().max(600, "Máximo 600 caracteres").optional(),
});

export type DatosDemo = z.infer<typeof esquemaDemo>;
