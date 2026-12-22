import { type FlashcardItem } from '../types/study';

export const FLASHCARDS: FlashcardItem[] = [
  // A01.1 Pensamiento matemático
  {
    id: 'fc-a011-1',
    areaId: 'A01.1',
    prompt: '¿Qué conviene revisar primero ante una sucesión numérica aparentemente irregular?',
    hint: 'Piensa en diferencias de segundo orden o series intercaladas.',
    answer: '1) Diferencias entre términos consecutivos; 2) Si oscila, separar posiciones pares e impares; 3) Cocientes (progresión geométrica); 4) Diferencias de segundo orden (patrón cuadrático).',
  },
  {
    id: 'fc-a011-2',
    areaId: 'A01.1',
    prompt: 'En la progresión aritmética a₁, a₂, a₃..., ¿cuál es la expresión general del término n?',
    answer: 'Se suma la diferencia común d exactamente (n − 1) veces al primer término.',
    formula: 'aₙ = a₁ + (n − 1)·d',
  },
  {
    id: 'fc-a011-3',
    areaId: 'A01.1',
    prompt: '¿Cómo evitar errores en problemas de dobleces y cortes de papel?',
    answer: 'Traza primero los ejes de simetría al desdoblar paso a paso (del último doblez al primero). Cada doblez duplica la simetría de los cortes que no caen sobre el pliegue.',
  },

  // A01.2 Álgebra
  {
    id: 'fc-a012-1',
    areaId: 'A01.2',
    prompt: '¿Cuál es el error algebraico más frecuente con √(a² + b²)?',
    answer: 'Creer que √(a² + b²) = a + b. La raíz cuadrada NO se distribuye sobre una suma ni una resta; solo sobre productos y cocientes.',
    formula: '√(a² + b²) ≠ a + b   |   √(a²·b²) = |a·b|',
  },
  {
    id: 'fc-a012-2',
    areaId: 'A01.2',
    prompt: '¿Qué indica el discriminante Δ = b² − 4ac en una ecuación cuadrática?',
    answer: 'Δ > 0: dos raíces reales distintas. Δ = 0: una raíz real doble. Δ < 0: dos raíces complejas conjugadas (sin solución real).',
    formula: 'x = (−b ± √(b² − 4ac)) / (2a)',
  },
  {
    id: 'fc-a012-3',
    areaId: 'A01.2',
    prompt: '¿Cómo se factoriza una diferencia de cuadrados y una diferencia de cubos?',
    answer: 'La diferencia de cuadrados da binomios conjugados; la de cubos usa "mismo signo, opuesto, siempre positivo".',
    formula: 'a²−b² = (a−b)(a+b)   |   a³−b³ = (a−b)(a²+ab+b²)',
  },

  // A01.3 Geometría y trigonometría
  {
    id: 'fc-a013-1',
    areaId: 'A01.3',
    prompt: 'Razones trigonométricas exactas de 30°, 45° y 60° (seno y coseno).',
    answer: 'Para sen θ: √1/2, √2/2, √3/2. Para cos θ, invierte el orden: √3/2, √2/2, √1/2. Tan θ = sen θ / cos θ.',
    formula: '30°: 1/2, √3/2 | 45°: √2/2, √2/2 | 60°: √3/2, 1/2',
  },
  {
    id: 'fc-a013-2',
    areaId: 'A01.3',
    prompt: 'Escribe la identidad trigonométrica pitagórica fundamental y sus dos derivadas.',
    answer: 'Divide la identidad fundamental entre cos²θ o sen²θ para obtener las versiones con secante y cosecante.',
    formula: 'sen²θ + cos²θ = 1 | tan²θ + 1 = sec²θ | 1 + cot²θ = csc²θ',
  },
  {
    id: 'fc-a013-3',
    areaId: 'A01.3',
    prompt: 'Propiedades básicas de los logaritmos para producto, cociente y potencia.',
    answer: 'Un logaritmo convierte multiplicación en suma, división en resta y exponente en factor multiplicativo.',
    formula: 'log(ab) = log a + log b | log(a/b) = log a − log b | log(aⁿ) = n log a',
  },

  // A02.1 Geometría analítica
  {
    id: 'fc-a021-1',
    areaId: 'A02.1',
    prompt: 'Condición algebraica para que dos rectas sean paralelas o perpendiculares.',
    answer: 'Paralelas: misma pendiente (m₁ = m₂). Perpendiculares: pendientes recíprocas y de signo contrario (m₁·m₂ = −1).',
    formula: 'y − y₁ = m(x − x₁)   |   m = (y₂ − y₁)/(x₂ − x₁)',
  },
  {
    id: 'fc-a021-2',
    areaId: 'A02.1',
    prompt: '¿Cómo identificar rápidamente qué cónica es Ax² + Cy² + Dx + Ey + F = 0 (sin término xy)?',
    answer: 'A = C (mismo signo): circunferencia. A ≠ C (mismo signo): elipse. A = 0 o C = 0: parábola. A y C de signos opuestos: hipérbola.',
    formula: 'B² − 4AC < 0 (elipse) · = 0 (parábola) · > 0 (hipérbola)',
  },
  {
    id: 'fc-a021-3',
    areaId: 'A02.1',
    prompt: 'Fórmulas de conversión entre coordenadas polares (r, θ) y cartesianas (x, y).',
    answer: 'De polares a cartesianas usa seno y coseno; de cartesianas a polares usa Pitágoras y arcotangente respetando el cuadrante.',
    formula: 'x = r cos θ,  y = r sen θ  |  r² = x² + y²,  tan θ = y/x',
  },

  // A02.2 Cálculo diferencial
  {
    id: 'fc-a022-1',
    areaId: 'A02.2',
    prompt: '¿Qué representa geométricamente la primera derivada f′(x₀)?',
    answer: 'La pendiente de la recta tangente a la curva y = f(x) en el punto x = x₀ (razón de cambio instantánea).',
    formula: 'f′(x₀) = lim[h→0] (f(x₀+h) − f(x₀)) / h',
  },
  {
    id: 'fc-a022-2',
    areaId: 'A02.2',
    prompt: 'Enuncia la regla de la cadena y el criterio de la segunda derivada para extremos.',
    answer: 'Deriva la función exterior y multiplica por la derivada interior. En un punto crítico (f′(c)=0): si f″(c) > 0 hay mínimo local; si f″(c) < 0 hay máximo local.',
    formula: 'd/dx [f(g(x))] = f′(g(x)) · g′(x)',
  },
  {
    id: 'fc-a022-3',
    areaId: 'A02.2',
    prompt: 'Derivadas esenciales de funciones producto y cociente.',
    answer: 'Producto: primero por derivada del segundo más segundo por derivada del primero. Cociente: abajo por derivada de arriba menos arriba por derivada de abajo, entre abajo al cuadrado.',
    formula: '(uv)′ = u′v + uv′   |   (u/v)′ = (u′v − uv′) / v²',
  },

  // A02.3 Cálculo integral
  {
    id: 'fc-a023-1',
    areaId: 'A02.3',
    prompt: '¿Cuál es la fórmula de integración por partes y qué regla mnemotécnica ayuda a elegir u?',
    answer: 'Usa ILATE (Inversas, Logarítmicas, Algebraicas, Trigonométricas, Exponenciales) para escoger u.',
    formula: '∫ u dv = u·v − ∫ v du',
  },
  {
    id: 'fc-a023-2',
    areaId: 'A02.3',
    prompt: '¿Qué establece el Teorema Fundamental del Cálculo para integrales definidas?',
    answer: 'Si F es una antiderivada de f continua en [a, b], la integral definida equivale a evaluar F en el límite superior menos el límite inferior.',
    formula: '∫[a,b] f(x) dx = F(b) − F(a)',
  },
  {
    id: 'fc-a023-3',
    areaId: 'A02.3',
    prompt: 'Integral de xⁿ y caso especial n = −1.',
    answer: 'Para n ≠ −1 suma uno al exponente y divide entre el nuevo exponente. Para n = −1 la antiderivada es el logaritmo natural del valor absoluto.',
    formula: '∫xⁿ dx = xⁿ⁺¹/(n+1) + C  |  ∫(1/x) dx = ln|x| + C',
  },

  // A02.4 Probabilidad y estadística
  {
    id: 'fc-a024-1',
    areaId: 'A02.4',
    prompt: 'Diferencia clave entre permutaciones y combinaciones.',
    answer: 'En permutaciones SÍ importa el orden (ej. podio, claves). En combinaciones NO importa el orden (ej. comités, subconjuntos).',
    formula: 'P(n,r) = n!/(n−r)!   |   C(n,r) = n!/[r!(n−r)!]',
  },
  {
    id: 'fc-a024-2',
    areaId: 'A02.4',
    prompt: 'Fórmula de probabilidad condicional P(A|B) y condición de independencia.',
    answer: 'A y B son independientes si la ocurrencia de uno no altera la probabilidad del otro: P(A|B) = P(A), o P(A∩B) = P(A)·P(B).',
    formula: 'P(A|B) = P(A ∩ B) / P(B)',
  },
  {
    id: 'fc-a024-3',
    areaId: 'A02.4',
    prompt: '¿Qué diferencia hay entre media, mediana y moda?',
    answer: 'Media: promedio aritmético (sensible a valores extremos). Mediana: dato central al ordenar. Moda: valor con mayor frecuencia.',
  },

  // A03a Física ICFM
  {
    id: 'fc-a03a-1',
    areaId: 'A03a',
    prompt: 'Enuncia las leyes de Kirchhoff para circuitos eléctricos.',
    answer: 'Nodos (corrientes): la suma de corrientes que entran es igual a la que sale (conservación de carga). Mallas (voltajes): la suma algebraica de voltajes en un lazo cerrado es cero (conservación de energía).',
    formula: 'ΣI_entra = ΣI_sale   |   ΣV_malla = 0   |   V = I·R',
  },
  {
    id: 'fc-a03a-2',
    areaId: 'A03a',
    prompt: 'Principio de Arquímedes y ecuación de Bernoulli (fluidos).',
    answer: 'Arquímedes: el empuje equivale al peso del fluido desalojado. Bernoulli expresa la conservación de energía por unidad de volumen en un fluido ideal.',
    formula: 'E = ρ·V_des·g   |   P + ½ρv² + ρgh = cte',
  },
  {
    id: 'fc-a03a-3',
    areaId: 'A03a',
    prompt: 'Ecuación de lentes delgadas y relación con el aumento lateral.',
    answer: 'Con d₀ distancia objeto y dᵢ distancia imagen: f > 0 para lentes convergentes y f < 0 para divergentes.',
    formula: '1/f = 1/d₀ + 1/dᵢ   |   M = −dᵢ / d₀',
  },
  {
    id: 'fc-a03a-4',
    areaId: 'A03a',
    prompt: 'Conservación de la energía mecánica y cantidad de movimiento.',
    answer: 'Sin fuerzas no conservativas (como fricción), Em = K + U permanece constante. En cualquier choque aislado se conserva el momento lineal total.',
    formula: 'K = ½mv²,  U = mgh   |   p = m·v,  J = Δp = F·Δt',
  },

  // A03b Química I–IV
  {
    id: 'fc-a03b-1',
    areaId: 'A03b',
    prompt: 'Regla para distinguir oxidación y reducción en balanceo redox.',
    answer: 'Oxidación: pérdida de electrones (el número de oxidación aumenta). Reducción: ganancia de electrones (el número de oxidación disminuye). El agente oxidante se reduce.',
  },
  {
    id: 'fc-a03b-2',
    areaId: 'A03b',
    prompt: 'Ecuación de gases ideales y relación de pH / pOH a 25 °C.',
    answer: 'Recuerda convertir temperatura a Kelvin (K = °C + 273.15). Solución ácida: pH < 7; neutra: pH = 7; básica: pH > 7.',
    formula: 'PV = nRT   |   pH = −log[H⁺]   |   pH + pOH = 14',
  },
  {
    id: 'fc-a03b-3',
    areaId: 'A03b',
    prompt: '¿Qué es el reactivo limitante en estequiometría?',
    answer: 'Es el reactivo que se consume por completo primero y determina la cantidad máxima de producto que puede formarse. El resto queda como reactivo en exceso.',
  },
  {
    id: 'fc-a03b-4',
    areaId: 'A03b',
    prompt: 'Prioridad básica de grupos funcionales en nomenclatura IUPAC.',
    answer: 'Ácido carboxílico (−oico) > éster (−oato) > aldehído (−al) > cetona (−ona) > alcohol (−ol) > alqueno (−eno) / alquino (−ino) > alcano (−ano).',
  },

  // A03c Biología básica
  {
    id: 'fc-a03c-1',
    areaId: 'A03c',
    prompt: 'Diferencias esenciales entre mitosis y meiosis.',
    answer: 'Mitosis: 1 división, genera 2 células diploides (2n) genéticamente idénticas (crecimiento y reparación). Meiosis: 2 divisiones, genera 4 gametos haploides (n) con variabilidad genética.',
  },
  {
    id: 'fc-a03c-2',
    areaId: 'A03c',
    prompt: 'Proporciones fenotípica y genotípica clásicas en una cruza monohíbrida Aa × Aa.',
    answer: 'Genotípica: 1 AA : 2 Aa : 1 aa (25% / 50% / 25%). Fenotípica (dominancia completa): 3 dominante : 1 recesivo (75% / 25%).',
  },
  {
    id: 'fc-a03c-3',
    areaId: 'A03c',
    prompt: 'Diferencia entre anabolismo y catabolismo.',
    answer: 'Anabolismo: construye moléculas complejas y requiere energía (ej. fotosíntesis). Catabolismo: degrada moléculas complejas y libera energía en forma de ATP (ej. respiración celular).',
  },

  // A04 Competencia escrita
  {
    id: 'fc-a04-1',
    areaId: 'A04',
    prompt: 'Regla clave para detectar uso incorrecto del gerundio.',
    answer: 'Es incorrecto el gerundio de posterioridad (acción que ocurre después de la principal, ej. "Salió, regresando dos horas después") y el gerundio adjetivo ("una caja conteniendo libros").',
  },
  {
    id: 'fc-a04-2',
    areaId: 'A04',
    prompt: 'Diferencia entre marcador discursivo causal, consecutivo y adversativo.',
    answer: 'Causal (porque, ya que, puesto que): indica origen. Consecutivo (por tanto, así que, en consecuencia): indica efecto. Adversativo (sin embargo, no obstante, pero): introduce contraste.',
  },
  {
    id: 'fc-a04-3',
    areaId: 'A04',
    prompt: 'Elementos mínimos de una referencia de libro en formato APA (7.ª ed.).',
    answer: 'Apellido, N. (Año). Título del libro en cursiva. Editorial.',
  },

  // A05 Competencia lectora
  {
    id: 'fc-a05-1',
    areaId: 'A05',
    prompt: '¿Qué diferencia existe entre un texto expositivo y uno argumentativo?',
    answer: 'El expositivo informa y explica un tema de forma objetiva; el argumentativo defiende una tesis u opinión mediante razones y evidencias para persuadir al lector.',
  },
  {
    id: 'fc-a05-2',
    areaId: 'A05',
    prompt: 'Diferencia entre metáfora, símil e hipérbole.',
    answer: 'Metáfora: identificación directa ("tus ojos son dos luceros"). Símil: comparación explícita con "como/parece". Hipérbole: exageración intencional ("te llamé mil veces").',
  },
  {
    id: 'fc-a05-3',
    areaId: 'A05',
    prompt: '¿Qué es una inferencia válida en comprensión lectora?',
    answer: 'Una conclusión no dicha de forma literal, pero deducida lógicamente a partir de las pistas explícitas del texto (nunca una suposición sin respaldo).',
  },

  // A06 Inglés (Reading comprehension)
  {
    id: 'fc-a06-1',
    areaId: 'A06',
    prompt: 'Estrategia rápida para textos cortos (noticias, carteles, menús, folletos) en ~77 s.',
    answer: '1) Lee la pregunta primero; 2) Identifica palabras clave (fechas, precios, horarios, nombres); 3) Haz scanning en el texto para ubicar la información explícita o la postura del autor.',
  },
  {
    id: 'fc-a06-2',
    areaId: 'A06',
    prompt: 'Expresiones frecuentes que señalan opinión frente a hecho en inglés.',
    answer: 'Opinión: "I believe", "in my view", "seems to", "best/worst", "should". Hecho: fechas, cifras, horarios, "is located at", "was published in".',
  },
  {
    id: 'fc-a06-3',
    areaId: 'A06',
    prompt: 'Falsos cognados comunes en lecturas del examen.',
    answer: 'Actually = en realidad (no actualmente). Library = biblioteca (no librería). Realize = darse cuenta (no realizar). Sensible = sensato (no sensible).',
  },

  // A07 Historia y entorno socioeconómico
  {
    id: 'fc-a07-1',
    areaId: 'A07',
    prompt: 'Orden cronológico básico de los modelos económicos de México (1940–actualidad).',
    answer: '1) Sustitución de Importaciones / ISI (1940–1954); 2) Desarrollo Estabilizador (1954–1970); 3) Desarrollo Compartido y crisis (1970–1982); 4) Modelo Neoliberal y apertura comercial (1982 en adelante).',
  },
  {
    id: 'fc-a07-2',
    areaId: 'A07',
    prompt: 'Artículos clave de la Constitución de 1917 que suelen evaluarse.',
    answer: 'Art. 3.°: educación. Art. 27: propiedad de la tierra y recursos naturales. Art. 123: derechos laborales.',
  },
  {
    id: 'fc-a07-3',
    areaId: 'A07',
    prompt: '¿Qué rasgos caracterizan al Estado benefactor y a la reordenación de la posguerra?',
    answer: 'El Estado benefactor intervino en economía, salud y educación tras la crisis de 1929. Tras 1945 nacieron la ONU, FMI y Banco Mundial, dando paso a la Guerra Fría (EE. UU. vs. URSS).',
  },
];
