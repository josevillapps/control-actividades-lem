// ============================================================
// CONFIGURACIÓN — edita estos valores antes de publicar el sitio
// ============================================================
const CONFIG = {
  // Client ID de OAuth 2.0 (Google Cloud Console > APIs y servicios > Credenciales)
  // Ver README.md paso 3 para crearlo.
  GOOGLE_CLIENT_ID: "PEGA_AQUI_TU_CLIENT_ID.apps.googleusercontent.com",

  // ID de la Google Sheet "Control de Actividades - La Estación Media"
  // Ya fue creada en tu Drive. Tomado de la URL de la hoja.
  SPREADSHEET_ID: "1jUikzTNvrErXJJwPcVi5KhyNM_m8P0Pl9lVfDAMyph8",

  // Clientes activos y su carpeta de entregables en Drive
  CLIENTS: [
    {
      name: "Constructora Equilátero",
      driveFolderUrl: "https://drive.google.com/drive/folders/1fB8t_cBTAcuyiGMUGTUSuYzXd4iouau1",
    },
    {
      name: "Clínica Dr. Luis Lasso",
      driveFolderUrl: "https://drive.google.com/drive/folders/1OUBEr6jJrDL_pcHdV08OwodEpEzrBAM4",
    },
    {
      name: "John Barreto MD",
      driveFolderUrl: "https://drive.google.com/drive/folders/1iavF0pK10YTAErymQThedgnAVETD2SyH",
    },
  ],

  SHEET_LINK: "https://docs.google.com/spreadsheets/d/1jUikzTNvrErXJJwPcVi5KhyNM_m8P0Pl9lVfDAMyph8/edit",
};
