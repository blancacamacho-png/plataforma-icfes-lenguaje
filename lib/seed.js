'use strict';

/**
 * Contenido de ejemplo alineado a la malla curricular colombiana:
 * - Estándares Básicos de Competencias del Lenguaje (MEN, 2006).
 * - Competencias de Lectura Crítica del ICFES Saber 11.
 * Una prueba diagnóstica por grado (6° a 11°), con 5 preguntas cada una.
 */

// Competencias de Lectura Crítica (ICFES Saber 11).
const COMPETENCIAS = {
  literal: 'Identificar y entender los contenidos locales del texto',
  inferencial: 'Comprender cómo se articulan las partes para darle sentido global',
  critico: 'Reflexionar a partir del texto y evaluar su contenido',
};

// Ejes (factores) de los Estándares de Lenguaje.
const EJES = {
  comprension: 'Comprensión e interpretación textual',
  literatura: 'Literatura',
  medios: 'Medios de comunicación y otros sistemas simbólicos',
};

const OPCIONES_A_D = ['A', 'B', 'C', 'D'];

const EXAMPLES = [
  // ===================== GRADO 6° =====================
  {
    id: 'ejemplo-grado-6',
    titulo: 'Prueba Diagnóstica de Lenguaje — Grado 6°',
    grado: 6,
    periodo: 'Periodo 1',
    competencia: 'Comprensión e interpretación textual',
    timePerQuestionSeconds: 90,
    preguntas: [
      {
        texto:
          'EL LEÓN Y EL RATÓN (fábula adaptada)\n\nUn león dormía tranquilamente en la selva cuando un pequeño ratón comenzó a correr sobre su cuerpo y lo despertó. Furioso, el león atrapó al ratón con su enorme pata y se disponía a devorarlo. El ratón, temblando, le suplicó: —Perdóname esta vez, majestad; si me dejas libre, algún día podré devolverte el favor. El león se echó a reír ante la idea de que un animal tan pequeño pudiera ayudarlo, pero, conmovido por su valentía, lo dejó marchar. Días después, el león cayó en una trampa de cazadores: una red resistente lo mantenía prisionero. El ratón escuchó sus rugidos, corrió hasta el lugar y, con sus pequeños dientes, royó la red hasta romperla y liberar al león. —¿Ves? —dijo el ratón—. Los más pequeños también podemos ayudar a los más grandes.',
        enunciado: '¿Qué hizo el ratón que despertó al león al comienzo de la historia?',
        opciones: [
          'Le gritó al oído con todas sus fuerzas',
          'Corrió sobre su cuerpo mientras dormía',
          'Lo mordió en una de sus patas',
          'Le arrojó una piedra pequeña',
        ],
        respuestaCorrecta: 1,
        explicacion:
          'El texto dice que "un pequeño ratón comenzó a correr sobre su cuerpo y lo despertó", lo cual corresponde a la opción B.',
        competencia: 'literal',
        eje: 'comprension',
      },
      {
        texto:
          'EL LEÓN Y EL RATÓN (fábula adaptada)\n\nUn león dormía tranquilamente en la selva cuando un pequeño ratón comenzó a correr sobre su cuerpo y lo despertó. Furioso, el león atrapó al ratón con su enorme pata y se disponía a devorarlo. El ratón, temblando, le suplicó: —Perdóname esta vez, majestad; si me dejas libre, algún día podré devolverte el favor. El león se echó a reír ante la idea de que un animal tan pequeño pudiera ayudarlo, pero, conmovido por su valentía, lo dejó marchar. Días después, el león cayó en una trampa de cazadores: una red resistente lo mantenía prisionero. El ratón escuchó sus rugidos, corrió hasta el lugar y, con sus pequeños dientes, royó la red hasta romperla y liberar al león. —¿Ves? —dijo el ratón—. Los más pequeños también podemos ayudar a los más grandes.',
        enunciado: '¿Por qué el león dejó libre al ratón la primera vez?',
        opciones: [
          'Porque tenía miedo de que el ratón lo mordiera',
          'Porque se distrajo con un ruido en la selva',
          'Porque se sintió conmovido por la valentía del ratón',
          'Porque el ratón le prometió llevarle comida',
        ],
        respuestaCorrecta: 2,
        explicacion:
          'El relato indica que el león, "conmovido por su valentía, lo dejó marchar".',
        competencia: 'literal',
        eje: 'comprension',
      },
      {
        texto:
          'EL LEÓN Y EL RATÓN (fábula adaptada)\n\nUn león dormía tranquilamente en la selva cuando un pequeño ratón comenzó a correr sobre su cuerpo y lo despertó. Furioso, el león atrapó al ratón con su enorme pata y se disponía a devorarlo. El ratón, temblando, le suplicó: —Perdóname esta vez, majestad; si me dejas libre, algún día podré devolverte el favor. El león se echó a reír ante la idea de que un animal tan pequeño pudiera ayudarlo, pero, conmovido por su valentía, lo dejó marchar. Días después, el león cayó en una trampa de cazadores: una red resistente lo mantenía prisionero. El ratón escuchó sus rugidos, corrió hasta el lugar y, con sus pequeños dientes, royó la red hasta romperla y liberar al león. —¿Ves? —dijo el ratón—. Los más pequeños también podemos ayudar a los más grandes.',
        enunciado: '¿Qué enseñanza (moraleja) transmite esta fábula?',
        opciones: [
          'Nunca se debe confiar en los desconocidos',
          'Quien ríe al final ríe mejor',
          'Los más pequeños también pueden ayudar a los más grandes',
          'Es peligroso dormir en la selva',
        ],
        respuestaCorrecta: 2,
        explicacion:
          'La moraleja se expresa en las palabras finales del ratón: "Los más pequeños también podemos ayudar a los más grandes".',
        competencia: 'inferencial',
        eje: 'comprension',
      },
      {
        texto:
          'AVISO — Biblioteca Escolar "Gabriel García Márquez"\n\nSe informa a los estudiantes de grado sexto que el préstamo de libros se realizará de lunes a viernes, de 8:00 a. m. a 1:00 p. m. Para llevar un libro a casa es indispensable presentar el carné estudiantil vigente y devolverlo en un plazo máximo de ocho días. Quien pierda o dañe un libro deberá reponerlo con un ejemplar igual.',
        enunciado: 'Según el aviso, ¿cuál es un requisito para llevar un libro a casa?',
        opciones: [
          'Pagar una multa de préstamo',
          'Presentar el carné estudiantil vigente',
          'Devolverlo el mismo día',
          'Tener una autorización escrita del rector',
        ],
        respuestaCorrecta: 1,
        explicacion:
          'El aviso indica que "es indispensable presentar el carné estudiantil vigente".',
        competencia: 'literal',
        eje: 'medios',
      },
      {
        texto:
          'AVISO — Biblioteca Escolar "Gabriel García Márquez"\n\nSe informa a los estudiantes de grado sexto que el préstamo de libros se realizará de lunes a viernes, de 8:00 a. m. a 1:00 p. m. Para llevar un libro a casa es indispensable presentar el carné estudiantil vigente y devolverlo en un plazo máximo de ocho días. Quien pierda o dañe un libro deberá reponerlo con un ejemplar igual.',
        enunciado: '¿Qué debe hacer un estudiante que dañó un libro prestado?',
        opciones: [
          'Reponerlo con un ejemplar igual',
          'Escribir una disculpa a la bibliotecaria',
          'Quedarse sin préstamos por un mes',
          'Pagar el doble del valor del libro',
        ],
        respuestaCorrecta: 0,
        explicacion:
          'El aviso establece: "Quien pierda o dañe un libro deberá reponerlo con un ejemplar igual".',
        competencia: 'literal',
        eje: 'medios',
      },
    ],
  },

  // ===================== GRADO 7° =====================
  {
    id: 'ejemplo-grado-7',
    titulo: 'Prueba Diagnóstica de Lenguaje — Grado 7°',
    grado: 7,
    periodo: 'Periodo 1',
    competencia: 'Comprensión e interpretación textual',
    timePerQuestionSeconds: 90,
    preguntas: [
      {
        texto:
          'NOTICIA — "Estudiantes colombianos crean filtro de agua con semillas de moringa"\n\nUn grupo de estudiantes de grado séptimo del colegio San Rafael, en Manizales, desarrolló un filtro casero para purificar agua usando semillas de moringa, un árbol común en varias regiones del país. Según explicó la profesora Carolina Gómez, el proyecto nació como una tarea de ciencias y terminó convertido en una solución para comunidades rurales que no tienen agua potable. El filtro, construido con materiales reciclados, logró eliminar más del 90% de las impurezas en las pruebas realizadas. El grupo presentará su proyecto en la feria regional de ciencia y tecnología el próximo mes.',
        enunciado: '¿De qué trata principalmente la noticia?',
        opciones: [
          'De la vida de la profesora Carolina Gómez',
          'De un proyecto estudiantil para purificar agua con semillas de moringa',
          'De la feria regional de ciencia y tecnología',
          'De la escasez de agua en todo el país',
        ],
        respuestaCorrecta: 1,
        explicacion:
          'La idea central es el proyecto de los estudiantes para crear un filtro de agua a partir de semillas de moringa.',
        competencia: 'literal',
        eje: 'medios',
      },
      {
        texto:
          'NOTICIA — "Estudiantes colombianos crean filtro de agua con semillas de moringa"\n\nUn grupo de estudiantes de grado séptimo del colegio San Rafael, en Manizales, desarrolló un filtro casero para purificar agua usando semillas de moringa, un árbol común en varias regiones del país. Según explicó la profesora Carolina Gómez, el proyecto nació como una tarea de ciencias y terminó convertido en una solución para comunidades rurales que no tienen agua potable. El filtro, construido con materiales reciclados, logró eliminar más del 90% de las impurezas en las pruebas realizadas. El grupo presentará su proyecto en la feria regional de ciencia y tecnología el próximo mes.',
        enunciado: 'Del texto se puede concluir que el proyecto',
        opciones: [
          'fue rechazado por las autoridades del municipio',
          'solo funciona con agua de lluvia',
          'pasó de ser una tarea escolar a una posible solución comunitaria',
          'fue desarrollado por universidades privadas',
        ],
        respuestaCorrecta: 2,
        explicacion:
          'El texto dice que "nació como una tarea de ciencias y terminó convertido en una solución para comunidades rurales".',
        competencia: 'inferencial',
        eje: 'medios',
      },
      {
        texto:
          'LA LUNA (poema adaptado)\n\nLa luna, redonda y blanca,\nnavega por el cielo oscuro;\nun barco de plata fina\nque cruza un inmenso mar.\n\nEn la noche silenciosa\nlos grillos cantan bajito,\ny el río, espejo dormido,\nla invita a su cristal.',
        enunciado: 'En el poema, ¿con qué se compara la luna?',
        opciones: [
          'Con un espejo dormido',
          'Con un barco de plata',
          'Con un grillo que canta',
          'Con un mar inmenso',
        ],
        respuestaCorrecta: 1,
        explicacion:
          'El poema dice que la luna es "un barco de plata fina que cruza un inmenso mar".',
        competencia: 'literal',
        eje: 'literatura',
      },
      {
        texto:
          'LA LUNA (poema adaptado)\n\nLa luna, redonda y blanca,\nnavega por el cielo oscuro;\nun barco de plata fina\nque cruza un inmenso mar.\n\nEn la noche silenciosa\nlos grillos cantan bajito,\ny el río, espejo dormido,\nla invita a su cristal.',
        enunciado: 'Al decir "el río, espejo dormido", el autor usa una',
        opciones: [
          'exageración (hipérbole)',
          'repetición de sonidos (aliteración)',
          'comparación implícita (metáfora)',
          'pregunta sin respuesta (retórica)',
        ],
        respuestaCorrecta: 2,
        explicacion:
          'Comparar el río con un espejo sin usar "como" es una metáfora, una comparación implícita.',
        competencia: 'inferencial',
        eje: 'literatura',
      },
      {
        texto:
          'LA LUNA (poema adaptado)\n\nLa luna, redonda y blanca,\nnavega por el cielo oscuro;\nun barco de plata fina\nque cruza un inmenso mar.\n\nEn la noche silenciosa\nlos grillos cantan bajito,\ny el río, espejo dormido,\nla invita a su cristal.',
        enunciado: 'El ambiente que describe el poema es',
        opciones: [
          'ruidoso y agitado',
          'tranquilo y nocturno',
          'alegre y festivo',
          'triste y sombrío',
        ],
        respuestaCorrecta: 1,
        explicacion:
          'El poema describe una noche "silenciosa" con grillos que "cantan bajito": un ambiente tranquilo y nocturno.',
        competencia: 'inferencial',
        eje: 'literatura',
      },
    ],
  },

  // ===================== GRADO 8° =====================
  {
    id: 'ejemplo-grado-8',
    titulo: 'Prueba Diagnóstica de Lenguaje — Grado 8°',
    grado: 8,
    periodo: 'Periodo 1',
    competencia: 'Comprensión e interpretación textual',
    timePerQuestionSeconds: 100,
    preguntas: [
      {
        texto:
          'OPINIÓN — "Menos pantallas, más páginas"\n\nEn los últimos años, el tiempo que los jóvenes dedican a las pantallas ha aumentado de forma vertiginosa. Aunque la tecnología ofrece ventajas innegables, preocupa que la lectura de textos largos y complejos haya disminuido. Leer un libro exige paciencia, atención sostenida y capacidad de imaginar; habilidades que no se desarrollan al deslizar rápidamente el dedo sobre una pantalla. No se trata de satanizar la tecnología, sino de recuperar el equilibrio: una hora de lectura en papel al día puede marcar una diferencia enorme en la formación del pensamiento crítico.',
        enunciado: 'Según el autor, la lectura de un libro exige',
        opciones: [
          'velocidad para leer muchas páginas',
          'paciencia, atención sostenida y capacidad de imaginar',
          'tener acceso a una biblioteca grande',
          'conocer el autor de la obra',
        ],
        respuestaCorrecta: 1,
        explicacion:
          'El texto afirma: "Leer un libro exige paciencia, atención sostenida y capacidad de imaginar".',
        competencia: 'literal',
        eje: 'comprension',
      },
      {
        texto:
          'OPINIÓN — "Menos pantallas, más páginas"\n\nEn los últimos años, el tiempo que los jóvenes dedican a las pantallas ha aumentado de forma vertiginosa. Aunque la tecnología ofrece ventajas innegables, preocupa que la lectura de textos largos y complejos haya disminuido. Leer un libro exige paciencia, atención sostenida y capacidad de imaginar; habilidades que no se desarrollan al deslizar rápidamente el dedo sobre una pantalla. No se trata de satanizar la tecnología, sino de recuperar el equilibrio: una hora de lectura en papel al día puede marcar una diferencia enorme en la formación del pensamiento crítico.',
        enunciado: 'La intención principal del autor es',
        opciones: [
          'informar sobre los avances tecnológicos',
          'persuadir al lector de recuperar el hábito de la lectura',
          'explicar cómo funcionan las pantallas táctiles',
          'prohibir el uso de los celulares en los colegios',
        ],
        respuestaCorrecta: 1,
        explicacion:
          'El autor busca convencer de que se debe "recuperar el equilibrio" y volver a leer: es un texto persuasivo.',
        competencia: 'inferencial',
        eje: 'comprension',
      },
      {
        texto:
          'OPINIÓN — "Menos pantallas, más páginas"\n\nEn los últimos años, el tiempo que los jóvenes dedican a las pantallas ha aumentado de forma vertiginosa. Aunque la tecnología ofrece ventajas innegables, preocupa que la lectura de textos largos y complejos haya disminuido. Leer un libro exige paciencia, atención sostenida y capacidad de imaginar; habilidades que no se desarrollan al deslizar rápidamente el dedo sobre una pantalla. No se trata de satanizar la tecnología, sino de recuperar el equilibrio: una hora de lectura en papel al día puede marcar una diferencia enorme en la formación del pensamiento crítico.',
        enunciado: '¿Cuál afirmación describe mejor la posición del autor frente a la tecnología?',
        opciones: [
          'La rechaza por completo por ser perjudicial',
          'La considera la única forma válida de aprender',
          'Reconoce sus ventajas pero propone un uso equilibrado',
          'La ignora y no se pronuncia sobre ella',
        ],
        respuestaCorrecta: 2,
        explicacion:
          'El autor aclara que "la tecnología ofrece ventajas innegables" y que no se trata de "satanizarla", sino de equilibrarla con la lectura.',
        competencia: 'critico',
        eje: 'comprension',
      },
      {
        texto:
          'ENCUESTA DE LECTURA — Grado 8° (40 estudiantes)\n\n• Leen por gusto: 15 estudiantes (37%)\n• Leen solo por tareas: 20 estudiantes (50%)\n• No leen nunca: 5 estudiantes (13%)\n\nPreferencias: novela 45%, cómic 30%, poesía 15%, otros 10%.',
        enunciado: 'Según los datos, ¿cuántos estudiantes leen únicamente por obligación (tareas)?',
        opciones: ['15', '20', '5', '18'],
        respuestaCorrecta: 1,
        explicacion: 'La tabla indica que 20 estudiantes (50%) leen solo por tareas.',
        competencia: 'literal',
        eje: 'medios',
      },
      {
        texto:
          'ENCUESTA DE LECTURA — Grado 8° (40 estudiantes)\n\n• Leen por gusto: 15 estudiantes (37%)\n• Leen solo por tareas: 20 estudiantes (50%)\n• No leen nunca: 5 estudiantes (13%)\n\nPreferencias: novela 45%, cómic 30%, poesía 15%, otros 10%.',
        enunciado: '¿Qué conclusión se puede obtener de los datos de la encuesta?',
        opciones: [
          'Todos los estudiantes leen por gusto',
          'La mayoría lee principalmente por obligación escolar',
          'Ningún estudiante prefiere la novela',
          'La poesía es el género más leído',
        ],
        respuestaCorrecta: 1,
        explicacion:
          'El 50% lee solo por tareas y el 13% no lee nunca; es decir, la mayoría no lee por iniciativa propia.',
        competencia: 'inferencial',
        eje: 'medios',
      },
    ],
  },

  // ===================== GRADO 9° =====================
  {
    id: 'ejemplo-grado-9',
    titulo: 'Prueba Diagnóstica de Lenguaje — Grado 9°',
    grado: 9,
    periodo: 'Periodo 1',
    competencia: 'Comprensión e interpretación textual',
    timePerQuestionSeconds: 100,
    preguntas: [
      {
        texto:
          'El realismo mágico no inventó a América Latina; más bien, aprendió a nombrarla. Cuando Gabriel García Márquez describió a Remedios la Bella ascendiendo al cielo mientras doblaba sábanas, no estaba exagerando: estaba traduciendo a lenguaje literario una forma particular de ver el mundo, donde lo maravilloso convive con lo cotidiano. La grandeza de Cien años de soledad no reside en su fantasía, sino en la manera como esa fantasía revela verdades profundas sobre la soledad, el poder y la memoria de un continente.',
        enunciado: 'Según el texto, ¿qué revela la fantasía de Cien años de soledad?',
        opciones: [
          'La imposibilidad de escribir novelas en América Latina',
          'Verdades profundas sobre la soledad, el poder y la memoria',
          'La superioridad de la literatura europea',
          'Que la realidad no existe en América Latina',
        ],
        respuestaCorrecta: 1,
        explicacion:
          'El texto dice que la fantasía "revela verdades profundas sobre la soledad, el poder y la memoria de un continente".',
        competencia: 'literal',
        eje: 'literatura',
      },
      {
        texto:
          'El realismo mágico no inventó a América Latina; más bien, aprendió a nombrarla. Cuando Gabriel García Márquez describió a Remedios la Bella ascendiendo al cielo mientras doblaba sábanas, no estaba exagerando: estaba traduciendo a lenguaje literario una forma particular de ver el mundo, donde lo maravilloso convive con lo cotidiano. La grandeza de Cien años de soledad no reside en su fantasía, sino en la manera como esa fantasía revela verdades profundas sobre la soledad, el poder y la memoria de un continente.',
        enunciado: 'Que el realismo mágico "aprendió a nombrar" a América Latina significa que',
        opciones: [
          'copió las novelas escritas en Europa',
          'encontró un lenguaje para expresar su realidad particular',
          'inventó hechos que nunca ocurrieron',
          'rechazó las tradiciones del continente',
        ],
        respuestaCorrecta: 1,
        explicacion:
          '"Nombrar" equivale aquí a encontrar palabras y una forma literaria para expresar la manera propia de ver el mundo en América Latina.',
        competencia: 'inferencial',
        eje: 'literatura',
      },
      {
        texto:
          'El realismo mágico no inventó a América Latina; más bien, aprendió a nombrarla. Cuando Gabriel García Márquez describió a Remedios la Bella ascendiendo al cielo mientras doblaba sábanas, no estaba exagerando: estaba traduciendo a lenguaje literario una forma particular de ver el mundo, donde lo maravilloso convive con lo cotidiano. La grandeza de Cien años de soledad no reside en su fantasía, sino en la manera como esa fantasía revela verdades profundas sobre la soledad, el poder y la memoria de un continente.',
        enunciado: '¿Cuál es la tesis central del texto?',
        opciones: [
          'El realismo mágico es un género sin importancia',
          'Cien años de soledad es una obra puramente fantástica',
          'La grandeza de García Márquez está en revelar verdades profundas mediante la fantasía',
          'América Latina solo puede entenderse con datos históricos',
        ],
        respuestaCorrecta: 2,
        explicacion:
          'La idea principal es que el valor de la obra no está en la fantasía en sí, sino en las verdades que esta revela.',
        competencia: 'critico',
        eje: 'literatura',
      },
      {
        texto:
          'ME GUSTAS CUANDO CALLAS (fragmento) — Pablo Neruda\n\nMe gustas cuando callas porque estás como ausente,\ny me oyes desde lejos, y mi voz no te toca.\nParece que los ojos se te hubieran volado\ny parece que un beso te cerrara la boca.',
        enunciado: 'En el fragmento, la voz del hablante',
        opciones: [
          'se escucha con mucha fuerza',
          'no alcanza a la persona amada',
          'es respondida de inmediato',
          'es ignorada por molestia',
        ],
        respuestaCorrecta: 1,
        explicacion:
          'El poema dice "mi voz no te toca", es decir, la voz del hablante no llega a la persona amada.',
        competencia: 'literal',
        eje: 'literatura',
      },
      {
        texto:
          'ME GUSTAS CUANDO CALLAS (fragmento) — Pablo Neruda\n\nMe gustas cuando callas porque estás como ausente,\ny me oyes desde lejos, y mi voz no te toca.\nParece que los ojos se te hubieran volado\ny parece que un beso te cerrara la boca.',
        enunciado: 'La expresión "estás como ausente" sugiere que la persona amada',
        opciones: [
          'se ha marchado para siempre',
          'está distante o ensimismada',
          'está durmiendo profundamente',
          'ha perdido la memoria',
        ],
        respuestaCorrecta: 1,
        explicacion:
          '"Como ausente" transmite la idea de una persona que, aunque presente, está distante o concentrada en sí misma.',
        competencia: 'inferencial',
        eje: 'literatura',
      },
    ],
  },

  // ===================== GRADO 10° =====================
  {
    id: 'ejemplo-grado-10',
    titulo: 'Prueba Diagnóstica de Lenguaje — Grado 10°',
    grado: 10,
    periodo: 'Periodo 1',
    competencia: 'Comprensión e interpretación textual',
    timePerQuestionSeconds: 110,
    preguntas: [
      {
        texto:
          'La democracia no es un estado que se alcanza de una vez y para siempre, sino un ejercicio que se renueva en cada decisión. Votar es importante, pero insuficiente: una sociedad democrática requiere ciudadanos capaces de dudar, de debatir con argumentos y de reconocer la legitimidad del que piensa distinto. Por eso, la escuela cumple un papel insustituible: allí se aprende, antes que nada, a escuchar.',
        enunciado: 'Según el texto, además del voto, una sociedad democrática requiere ciudadanos',
        opciones: [
          'capaces de dudar, debatir con argumentos y reconocer al que piensa distinto',
          'que obedezcan sin cuestionar a las autoridades',
          'que siempre estén de acuerdo entre sí',
          'que participen solo en época de elecciones',
        ],
        respuestaCorrecta: 0,
        explicacion:
          'El texto lo afirma explícitamente: "requiere ciudadanos capaces de dudar, de debatir con argumentos y de reconocer la legitimidad del que piensa distinto".',
        competencia: 'literal',
        eje: 'comprension',
      },
      {
        texto:
          'La democracia no es un estado que se alcanza de una vez y para siempre, sino un ejercicio que se renueva en cada decisión. Votar es importante, pero insuficiente: una sociedad democrática requiere ciudadanos capaces de dudar, de debatir con argumentos y de reconocer la legitimidad del que piensa distinto. Por eso, la escuela cumple un papel insustituible: allí se aprende, antes que nada, a escuchar.',
        enunciado: '¿Qué papel le asigna el autor a la escuela?',
        opciones: [
          'Transmitir contenidos de memoria',
          'Formar para el trabajo únicamente',
          'Enseñar a escuchar y a convivir democráticamente',
          'Reemplazar a la familia en la crianza',
        ],
        respuestaCorrecta: 2,
        explicacion:
          'El autor dice que en la escuela "se aprende, antes que nada, a escuchar", habilidad esencial para la convivencia democrática.',
        competencia: 'inferencial',
        eje: 'comprension',
      },
      {
        texto:
          'La democracia no es un estado que se alcanza de una vez y para siempre, sino un ejercicio que se renueva en cada decisión. Votar es importante, pero insuficiente: una sociedad democrática requiere ciudadanos capaces de dudar, de debatir con argumentos y de reconocer la legitimidad del que piensa distinto. Por eso, la escuela cumple un papel insustituible: allí se aprende, antes que nada, a escuchar.',
        enunciado: '¿Cuál de los siguientes títulos sintetiza mejor la idea del texto?',
        opciones: [
          '"La escuela y sus contenidos"',
          '"La democracia como ejercicio permanente"',
          '"El voto como única obligación"',
          '"Cómo ganar una elección"',
        ],
        respuestaCorrecta: 1,
        explicacion:
          'La idea central es que la democracia no se logra de una vez, sino que es un ejercicio que se renueva constantemente.',
        competencia: 'critico',
        eje: 'comprension',
      },
      {
        texto:
          'EVOLUCIÓN DEL ÍNDICE DE LECTURA EN COLOMBIA (libros leídos por persona al año)\n\n2018: 2,7  •  2020: 2,5  •  2022: 2,9  •  2024: 3,2',
        enunciado: 'Según la gráfica, ¿en qué año se registró el mayor número de libros leídos por persona?',
        opciones: ['2018', '2020', '2022', '2024'],
        respuestaCorrecta: 3,
        explicacion: 'El valor más alto es 3,2, correspondiente al año 2024.',
        competencia: 'literal',
        eje: 'medios',
      },
      {
        texto:
          'EVOLUCIÓN DEL ÍNDICE DE LECTURA EN COLOMBIA (libros leídos por persona al año)\n\n2018: 2,7  •  2020: 2,5  •  2022: 2,9  •  2024: 3,2',
        enunciado: '¿Qué tendencia general muestran los datos?',
        opciones: [
          'Un descenso constante durante todo el período',
          'Un aumento en los últimos años, con una caída en 2020',
          'Un valor estable sin cambios',
          'Una caída en 2024 respecto a 2022',
        ],
        respuestaCorrecta: 1,
        explicacion:
          'El índice baja en 2020 (2,5) y luego sube hasta 3,2 en 2024: aumento general con una caída puntual en 2020.',
        competencia: 'inferencial',
        eje: 'medios',
      },
    ],
  },

  // ===================== GRADO 11° =====================
  {
    id: 'ejemplo-grado-11',
    titulo: 'Prueba Diagnóstica de Lenguaje — Grado 11°',
    grado: 11,
    periodo: 'Periodo 1',
    competencia: 'Comprensión e interpretación textual',
    timePerQuestionSeconds: 110,
    preguntas: [
      {
        texto:
          'La memoria no es un archivo que guarda el pasado tal como fue, sino una reconstrucción activa del presente. Recordamos para comprender, para juzgar, para sanar. Por eso, cuando una sociedad decide olvidar, no pierde solo información: pierde la posibilidad de entender quién es. La historia, entonces, no es un lujo académico, sino una necesidad ética.',
        enunciado: 'Según el texto, la memoria es',
        opciones: [
          'un archivo exacto del pasado',
          'una reconstrucción activa del presente',
          'una carga que conviene olvidar',
          'un asunto exclusivamente académico',
        ],
        respuestaCorrecta: 1,
        explicacion:
          'El texto afirma: "La memoria no es un archivo que guarda el pasado tal como fue, sino una reconstrucción activa del presente".',
        competencia: 'literal',
        eje: 'comprension',
      },
      {
        texto:
          'La memoria no es un archivo que guarda el pasado tal como fue, sino una reconstrucción activa del presente. Recordamos para comprender, para juzgar, para sanar. Por eso, cuando una sociedad decide olvidar, no pierde solo información: pierde la posibilidad de entender quién es. La historia, entonces, no es un lujo académico, sino una necesidad ética.',
        enunciado: 'Según el autor, cuando una sociedad decide olvidar',
        opciones: [
          'gana tranquilidad y avanza más rápido',
          'pierde la posibilidad de entender quién es',
          'conserva mejor sus tradiciones',
          'se protege de los errores del pasado',
        ],
        respuestaCorrecta: 1,
        explicacion:
          'El texto dice que una sociedad que olvida "pierde la posibilidad de entender quién es".',
        competencia: 'literal',
        eje: 'comprension',
      },
      {
        texto:
          'La memoria no es un archivo que guarda el pasado tal como fue, sino una reconstrucción activa del presente. Recordamos para comprender, para juzgar, para sanar. Por eso, cuando una sociedad decide olvidar, no pierde solo información: pierde la posibilidad de entender quién es. La historia, entonces, no es un lujo académico, sino una necesidad ética.',
        enunciado: 'La afirmación "la historia no es un lujo académico, sino una necesidad ética" implica que',
        opciones: [
          'estudiar historia es opcional y decorativo',
          'conocer la historia es un deber moral, no un adorno',
          'la historia solo interesa a los historiadores',
          'la ética no tiene relación con el pasado',
        ],
        respuestaCorrecta: 1,
        explicacion:
          'Calificar la historia de "necesidad ética" significa que conocerla es una obligación moral, no un simple adorno académico.',
        competencia: 'critico',
        eje: 'comprension',
      },
      {
        texto:
          'RESULTADOS SABER 11 — LECTURA CRÍTICA (puntaje promedio nacional)\n\n2019: 53  •  2021: 54  •  2023: 55  •  2025: 57',
        enunciado: 'Según los datos, ¿cuál fue el puntaje promedio en 2025?',
        opciones: ['53', '54', '55', '57'],
        respuestaCorrecta: 3,
        explicacion: 'La serie indica que en 2025 el puntaje promedio fue 57.',
        competencia: 'literal',
        eje: 'medios',
      },
      {
        texto:
          'RESULTADOS SABER 11 — LECTURA CRÍTICA (puntaje promedio nacional)\n\n2019: 53  •  2021: 54  •  2023: 55  •  2025: 57',
        enunciado: '¿Qué tendencia muestra la serie de puntajes?',
        opciones: [
          'Un descenso constante entre 2019 y 2025',
          'Un aumento lento pero sostenido del puntaje',
          'Un comportamiento totalmente irregular',
          'Un valor idéntico en todos los años',
        ],
        respuestaCorrecta: 1,
        explicacion:
          'Los puntajes suben de forma gradual: 53, 54, 55 y 57, lo que indica un aumento lento y sostenido.',
        competencia: 'inferencial',
        eje: 'medios',
      },
    ],
  },
];

// Estudiantes de ejemplo para poder probar la plataforma de inmediato.
const EXAMPLE_STUDENTS = [
  { nombre: 'Valentina', apellido: 'Gómez', grado: 6, grupo: '01' },
  { nombre: 'Andrés', apellido: 'Pérez', grado: 6, grupo: '02' },
  { nombre: 'Santiago', apellido: 'Rodríguez', grado: 8, grupo: '01' },
  { nombre: 'Mariana', apellido: 'López', grado: 11, grupo: '01' },
];

function seedExampleContent(store) {
  const { db, generateId, generateStudentCode, save } = store;
  let addedExams = 0;
  let addedStudents = 0;

  for (const exam of EXAMPLES) {
    if (db.exams.some((e) => e.id === exam.id)) continue;
    db.exams.push({
      ...exam,
      grupo: exam.grupo || '',
      estado: 'publicada',
      intentosPermitidos: db.settings.defaultAttemptsAllowed,
      mostrarRespuestas: db.settings.showAnswersAfterSubmit,
      creadoEl: new Date().toISOString(),
    });
    addedExams++;
  }

  for (const s of EXAMPLE_STUDENTS) {
    if (db.students.some((x) => x.nombre === s.nombre && x.apellido === s.apellido)) continue;
    db.students.push({
      id: generateId(),
      nombre: s.nombre,
      apellido: s.apellido,
      grado: s.grado,
      grupo: s.grupo || '',
      codigo: generateStudentCode(),
      activo: true,
      creadoEl: new Date().toISOString(),
    });
    addedStudents++;
  }

  if (addedExams || addedStudents) save();
  return { addedExams, addedStudents };
}

// Permite ejecutar `node lib/seed.js` para re-agregar el contenido de ejemplo.
if (require.main === module) {
  const store = require('./store');
  const r = seedExampleContent(store);
  console.log(`Contenido de ejemplo restaurado: ${r.addedExams} pruebas, ${r.addedStudents} estudiantes.`);
}

module.exports = { EXAMPLES, COMPETENCIAS, EJES, OPCIONES_A_D, seedExampleContent };
