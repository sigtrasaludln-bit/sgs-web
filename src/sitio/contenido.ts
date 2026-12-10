/**
 * Textos de la página pública. Edítalos aquí sin tocar el diseño.
 * Lo que está vacío ('') no se muestra. Revisa con la Junta Directiva antes de publicar.
 */
export const SITIO = {
  nombre: 'SIGTRASALUD Lima Norte',
  lema: 'Sindicato de trabajadores de los establecimientos de salud de la DIRIS Lima Norte',
  // Si tienen logo, ponlo en public/logo.png y escribe aquí '/logo.png'.
  logo: '',

  quienesSomos: [
    'Somos la organización que representa y defiende los derechos laborales de los trabajadores nombrados (D.L. 276) y CAS (D.L. 1057) de los centros, puestos y centros de salud mental comunitaria de la DIRIS Lima Norte.',
    'Trabajamos por condiciones dignas, el respeto de los acuerdos colectivos y el bienestar de cada afiliado y su familia.',
  ],
  registro: 'Organización sindical inscrita en el Registro de Organizaciones Sindicales de Servidores Públicos (ROSSP).',

  afiliacion: {
    // Beneficios que se muestran en «¿Por qué afiliarme?» (icono: presente | defensa | representacion | capacitacion)
    beneficios: [
      { icono: 'presente', titulo: 'Presente Navideño', texto: 'Cada año, para los afiliados con sus aportes al día.' },
      { icono: 'defensa', titulo: 'Defensa legal y laboral', texto: 'Asesoría ante despidos, sanciones o cambios de condición.' },
      { icono: 'representacion', titulo: 'Representación', texto: 'Tu voz ante la DIRIS Lima Norte y en la negociación colectiva.' },
      { icono: 'capacitacion', titulo: 'Capacitaciones', texto: 'Cursos y talleres para tu desarrollo profesional.' },
    ],
    requisitos: [
      'Soy nombrado (D.L. 276) o CAS (D.L. 1057)',
      'Trabajo en un EESS de la DIRIS Lima Norte',
      'Tengo mi DNI o Carnet de Extranjería',
    ],
    // imagen: ruta de una foto en public/ (p. ej. '/afiliacion/paso1.webp'); si está vacía se usa la ilustración.
    pasos: [
      { titulo: 'Verifica que puedes afiliarte', texto: 'Pueden afiliarse los trabajadores nombrados (D.L. 276) y CAS (D.L. 1057) de cualquier establecimiento de salud de la DIRIS Lima Norte.', etiquetas: ['Nombrado', 'CAS', 'DIRIS Lima Norte'], imagen: '' },
      { titulo: 'Llena tu ficha', texto: 'Con tu DNI o Carnet de Extranjería. Puedes hacerlo con el delegado de tu establecimiento o con la Junta Directiva.', etiquetas: ['DNI o CE', '5 minutos'], imagen: '' },
      { titulo: 'Autoriza tu cuota', texto: 'La cuota es de S/ 12 al mes y se descuenta por planilla: S/ 10 de cuota sindical y S/ 2 para el Presente Navideño.', etiquetas: ['S/ 12 al mes', 'Por planilla'], imagen: '' },
      { titulo: '¡Bienvenido al sindicato!', texto: 'Desde ese momento eres parte de SIGTRASALUD Lima Norte: con voz, voto y todos los beneficios.', etiquetas: [], imagen: '' },
    ],
    // Enlace al formulario de afiliación en línea. Mientras esté vacío, el botón dice «Ficha en línea: muy pronto».
    formulario: '',
  },

  presente: {
    titulo: 'Presente Navideño',
    texto: 'Cada año, los afiliados con sus aportes de enero a noviembre al día reciben el Presente Navideño. Si te falta algún mes, puedes regularizarlo con S/ 2.30 por mes antes de la entrega. Los casos especiales los evalúa la Secretaría General.',
  },

  // Datos de contacto: deja '' lo que no tengan; no se mostrará.
  contacto: {
    correo: '',
    whatsapp: '',       // solo números, con código de país: 51987654321
    facebook: '',       // enlace completo
    direccion: '',
    horario: '',
  },
}
