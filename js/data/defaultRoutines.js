// Rutinas predeterminadas de GYM-RUTINE con estética editorial deportiva
export const DEFAULT_ROUTINES = [
  {
    id: "routine_push_day",
    title: "Push Day • Torso Empuje",
    description: "Desarrollo hipertrófico de pectoral mayor, deltoides anterior/lateral y tríceps.",
    category: "Torso Empuje",
    gymName: "Iron Temple Gym",
    coverImage: "https://images.unsplash.com/photo-1571019614242-c5c5dee9f50b?w=900&auto=format&fit=crop&q=80",
    createdAt: "2026-01-10T08:00:00.000Z",
    exercises: [
      {
        exerciseId: "ex_113_barbell_bench_press",
        name: "Press de Banca Plano con Barra",
        muscleGroup: "chest",
        primaryMuscles: ["chest"],
        secondaryMuscles: ["triceps", "shoulders"],
        image: "https://images.unsplash.com/photo-1571019614242-c5c5dee9f50b?w=800&auto=format&fit=crop&q=80",
        video: "https://www.youtube.com/watch?v=rT7DgCr-3pg",
        restTime: 90,
        targetSetsReps: "4 SERIES × 8-10 REPS",
        notes: "Retracción escapular firme, barra a la altura del esternón.",
        isSupersetWithNext: false,
        sets: [
          { setNumber: 1, previousWeight: 60, weight: 65, unit: "kg", reps: 10, completed: false },
          { setNumber: 2, previousWeight: 65, weight: 70, unit: "kg", reps: 10, completed: false },
          { setNumber: 3, previousWeight: 70, weight: 75, unit: "kg", reps: 8, completed: false },
          { setNumber: 4, previousWeight: 75, weight: 80, unit: "kg", reps: 6, completed: false }
        ]
      },
      {
        exerciseId: "ex_392_incline_dumbbell_press",
        name: "Press Inclinado con Mancuernas 30°",
        muscleGroup: "chest",
        primaryMuscles: ["chest"],
        secondaryMuscles: ["shoulders", "triceps"],
        image: "https://images.unsplash.com/photo-1583454110551-21f2fa2afe61?w=800&auto=format&fit=crop&q=80",
        video: "https://www.youtube.com/watch?v=8iPEnn-ltC8",
        restTime: 75,
        targetSetsReps: "3 SERIES × 10-12 REPS",
        notes: "Banco a 30 grados para enfatizar haz clavicular.",
        isSupersetWithNext: false,
        sets: [
          { setNumber: 1, previousWeight: 22, weight: 24, unit: "kg", reps: 12, completed: false },
          { setNumber: 2, previousWeight: 24, weight: 26, unit: "kg", reps: 10, completed: false },
          { setNumber: 3, previousWeight: 26, weight: 28, unit: "kg", reps: 8, completed: false }
        ]
      },
      {
        exerciseId: "ex_647_standing_overhead_press",
        name: "Press Militar de Hombros (Overhead Press)",
        muscleGroup: "shoulders",
        primaryMuscles: ["shoulders"],
        secondaryMuscles: ["triceps", "traps"],
        image: "https://images.unsplash.com/photo-1541534741688-6078c6bfb5c5?w=800&auto=format&fit=crop&q=80",
        video: "https://www.youtube.com/watch?v=2yjwXTZQDDI",
        restTime: 90,
        targetSetsReps: "3 SERIES × 8-10 REPS",
        notes: "Apretar glúteos y abdomen durante todo el empuje vertical.",
        isSupersetWithNext: false,
        sets: [
          { setNumber: 1, previousWeight: 40, weight: 45, unit: "kg", reps: 10, completed: false },
          { setNumber: 2, previousWeight: 45, weight: 50, unit: "kg", reps: 8, completed: false },
          { setNumber: 3, previousWeight: 50, weight: 50, unit: "kg", reps: 8, completed: false }
        ]
      },
      {
        exerciseId: "ex_472_lateral_raises",
        name: "Elevaciones Laterales con Mancuerna",
        muscleGroup: "shoulders",
        primaryMuscles: ["shoulders"],
        secondaryMuscles: ["traps"],
        image: "https://images.unsplash.com/photo-1534438327276-14e5300c3a48?w=800&auto=format&fit=crop&q=80",
        video: "https://www.youtube.com/watch?v=3VcKaXpzqRo",
        restTime: 60,
        targetSetsReps: "4 SERIES × 12-15 REPS",
        notes: "Ligera flexión de codos, subir hasta la horizontal sin balanceos.",
        isSupersetWithNext: true,
        sets: [
          { setNumber: 1, previousWeight: 10, weight: 12, unit: "kg", reps: 15, completed: false },
          { setNumber: 2, previousWeight: 12, weight: 12, unit: "kg", reps: 15, completed: false },
          { setNumber: 3, previousWeight: 12, weight: 14, unit: "kg", reps: 12, completed: false },
          { setNumber: 4, previousWeight: 14, weight: 14, unit: "kg", reps: 12, completed: false }
        ]
      },
      {
        exerciseId: "ex_701_triceps_pushdown",
        name: "Extensión de Tríceps en Polea Alta",
        muscleGroup: "arms",
        primaryMuscles: ["triceps"],
        secondaryMuscles: ["forearms"],
        image: "https://images.unsplash.com/photo-1581009146145-b5ef050c2e1e?w=800&auto=format&fit=crop&q=80",
        video: "https://www.youtube.com/watch?v=2-LAMcpzODU",
        restTime: 60,
        targetSetsReps: "3 SERIES × 12-15 REPS",
        notes: "Codos pegados al torso, bloqueo completo abajo con contracción pico.",
        isSupersetWithNext: false,
        sets: [
          { setNumber: 1, previousWeight: 25, weight: 27.5, unit: "kg", reps: 12, completed: false },
          { setNumber: 2, previousWeight: 27.5, weight: 30, unit: "kg", reps: 12, completed: false },
          { setNumber: 3, previousWeight: 30, weight: 32.5, unit: "kg", reps: 10, completed: false }
        ]
      }
    ]
  },
  {
    id: "routine_pull_day",
    title: "Pull Day • Torso Tracción",
    description: "Amplitud y densidad dorsal, bíceps braquial y deltoides posterior.",
    category: "Torso Tracción",
    gymName: "Iron Temple Gym",
    coverImage: "https://images.unsplash.com/photo-1603287681836-b174ce5074c2?w=900&auto=format&fit=crop&q=80",
    createdAt: "2026-01-11T09:30:00.000Z",
    exercises: [
      {
        exerciseId: "ex_158_barbell_deadlift",
        name: "Peso Muerto Convencional con Barra",
        muscleGroup: "back",
        primaryMuscles: ["lower back", "hamstrings", "glutes"],
        secondaryMuscles: ["traps", "lats", "forearms"],
        image: "https://images.unsplash.com/photo-1603287681836-b174ce5074c2?w=800&auto=format&fit=crop&q=80",
        video: "https://www.youtube.com/watch?v=op9kVnSso6Q",
        restTime: 120,
        targetSetsReps: "4 SERIES × 5-8 REPS",
        notes: "Espalda neutra, empuje con los talones, barra pegada a las tibias.",
        isSupersetWithNext: false,
        sets: [
          { setNumber: 1, previousWeight: 100, weight: 110, unit: "kg", reps: 8, completed: false },
          { setNumber: 2, previousWeight: 110, weight: 120, unit: "kg", reps: 6, completed: false },
          { setNumber: 3, previousWeight: 120, weight: 130, unit: "kg", reps: 5, completed: false },
          { setNumber: 4, previousWeight: 130, weight: 135, unit: "kg", reps: 5, completed: false }
        ]
      },
      {
        exerciseId: "ex_452_lat_pulldown",
        name: "Jalón al Pecho en Polea (Agarre Ancho)",
        muscleGroup: "back",
        primaryMuscles: ["lats"],
        secondaryMuscles: ["biceps", "middle back"],
        image: "https://images.unsplash.com/photo-1581009146145-b5ef050c2e1e?w=800&auto=format&fit=crop&q=80",
        video: "https://www.youtube.com/watch?v=CAwf7n6Luuc",
        restTime: 90,
        targetSetsReps: "3 SERIES × 10-12 REPS",
        notes: "Tirar con los codos apuntando al suelo, pecho arriba.",
        isSupersetWithNext: false,
        sets: [
          { setNumber: 1, previousWeight: 55, weight: 60, unit: "kg", reps: 12, completed: false },
          { setNumber: 2, previousWeight: 60, weight: 65, unit: "kg", reps: 10, completed: false },
          { setNumber: 3, previousWeight: 65, weight: 70, unit: "kg", reps: 8, completed: false }
        ]
      },
      {
        exerciseId: "ex_178_barbell_bent_over_row",
        name: "Remo con Barra Pronométrico 70°",
        muscleGroup: "back",
        primaryMuscles: ["middle back", "lats"],
        secondaryMuscles: ["biceps", "lower back"],
        image: "https://images.unsplash.com/photo-1517838277536-f5f99be501cd?w=800&auto=format&fit=crop&q=80",
        video: "https://www.youtube.com/watch?v=FWJR5Ve8gkQ",
        restTime: 90,
        targetSetsReps: "3 SERIES × 8-10 REPS",
        notes: "Tronco estable a 70 grados, llevar barra hacia el ombligo.",
        isSupersetWithNext: false,
        sets: [
          { setNumber: 1, previousWeight: 50, weight: 55, unit: "kg", reps: 10, completed: false },
          { setNumber: 2, previousWeight: 55, weight: 60, unit: "kg", reps: 10, completed: false },
          { setNumber: 3, previousWeight: 60, weight: 65, unit: "kg", reps: 8, completed: false }
        ]
      },
      {
        exerciseId: "ex_212_barbell_curl",
        name: "Curl de Bíceps con Barra Z",
        muscleGroup: "arms",
        primaryMuscles: ["biceps"],
        secondaryMuscles: ["forearms"],
        image: "https://images.unsplash.com/photo-1581009146145-b5ef050c2e1e?w=800&auto=format&fit=crop&q=80",
        video: "https://www.youtube.com/watch?v=ykJmrZ5v0Oo",
        restTime: 60,
        targetSetsReps: "3 SERIES × 10-12 REPS",
        notes: "Sin balanceo lumbar, fase excéntrica controlada de 2 segundos.",
        isSupersetWithNext: true,
        sets: [
          { setNumber: 1, previousWeight: 25, weight: 30, unit: "kg", reps: 10, completed: false },
          { setNumber: 2, previousWeight: 30, weight: 30, unit: "kg", reps: 10, completed: false },
          { setNumber: 3, previousWeight: 30, weight: 35, unit: "kg", reps: 8, completed: false }
        ]
      },
      {
        exerciseId: "ex_381_face_pull",
        name: "Face Pull en Polea con Cuerda",
        muscleGroup: "shoulders",
        primaryMuscles: ["shoulders", "traps"],
        secondaryMuscles: ["neck", "middle back"],
        image: "https://images.unsplash.com/photo-1534438327276-14e5300c3a48?w=800&auto=format&fit=crop&q=80",
        video: "https://www.youtube.com/watch?v=rep-qVOkqgk",
        restTime: 60,
        targetSetsReps: "3 SERIES × 12-15 REPS",
        notes: "Salud del manguito rotador y retracción en deltoides posterior.",
        isSupersetWithNext: false,
        sets: [
          { setNumber: 1, previousWeight: 20, weight: 22.5, unit: "kg", reps: 15, completed: false },
          { setNumber: 2, previousWeight: 22.5, weight: 25, unit: "kg", reps: 15, completed: false },
          { setNumber: 3, previousWeight: 25, weight: 27.5, unit: "kg", reps: 12, completed: false }
        ]
      }
    ]
  },
  {
    id: "routine_legs_day",
    title: "Leg Day • Pierna & Glúteo",
    description: "Volumen e intensidad para cuádriceps, cadena posterior y pantorrillas.",
    category: "Pierna Completa",
    gymName: "Metropolis Fitness Club",
    coverImage: "https://images.unsplash.com/photo-1434608519344-49d77a699e1d?w=900&auto=format&fit=crop&q=80",
    createdAt: "2026-01-12T17:00:00.000Z",
    exercises: [
      {
        exerciseId: "ex_642_barbell_squat",
        name: "Sentadilla Trasera con Barra (Back Squat)",
        muscleGroup: "legs",
        primaryMuscles: ["quads", "glutes"],
        secondaryMuscles: ["hamstrings", "calves", "lower back"],
        image: "https://images.unsplash.com/photo-1434608519344-49d77a699e1d?w=800&auto=format&fit=crop&q=80",
        video: "https://www.youtube.com/watch?v=bEv6CCg2BC8",
        restTime: 120,
        targetSetsReps: "4 SERIES × 6-10 REPS",
        notes: "Profundidad paralela o sub-paralela, rodillas alineadas.",
        isSupersetWithNext: false,
        sets: [
          { setNumber: 1, previousWeight: 80, weight: 90, unit: "kg", reps: 10, completed: false },
          { setNumber: 2, previousWeight: 90, weight: 100, unit: "kg", reps: 8, completed: false },
          { setNumber: 3, previousWeight: 100, weight: 110, unit: "kg", reps: 6, completed: false },
          { setNumber: 4, previousWeight: 110, weight: 115, unit: "kg", reps: 5, completed: false }
        ]
      },
      {
        exerciseId: "ex_476_leg_press",
        name: "Prensa de Piernas Inclinada 45°",
        muscleGroup: "legs",
        primaryMuscles: ["quads"],
        secondaryMuscles: ["glutes", "hamstrings"],
        image: "https://images.unsplash.com/photo-1517838277536-f5f99be501cd?w=800&auto=format&fit=crop&q=80",
        video: "https://www.youtube.com/watch?v=IZxyjW7MPJQ",
        restTime: 90,
        targetSetsReps: "3 SERIES × 10-12 REPS",
        notes: "No bloquear rodillas en extensión total. Rango completo.",
        isSupersetWithNext: false,
        sets: [
          { setNumber: 1, previousWeight: 160, weight: 180, unit: "kg", reps: 12, completed: false },
          { setNumber: 2, previousWeight: 180, weight: 200, unit: "kg", reps: 10, completed: false },
          { setNumber: 3, previousWeight: 200, weight: 220, unit: "kg", reps: 10, completed: false }
        ]
      },
      {
        exerciseId: "ex_490_romanian_deadlift",
        name: "Peso Muerto Rumano con Mancuernas",
        muscleGroup: "legs",
        primaryMuscles: ["hamstrings", "glutes"],
        secondaryMuscles: ["lower back"],
        image: "https://images.unsplash.com/photo-1603287681836-b174ce5074c2?w=800&auto=format&fit=crop&q=80",
        video: "https://www.youtube.com/watch?v=JCXUYuzwNrM",
        restTime: 90,
        targetSetsReps: "3 SERIES × 10-12 REPS",
        notes: "Bisagra de cadera hacia atrás hasta sentir estiramiento en isquios.",
        isSupersetWithNext: false,
        sets: [
          { setNumber: 1, previousWeight: 28, weight: 30, unit: "kg", reps: 12, completed: false },
          { setNumber: 2, previousWeight: 30, weight: 32, unit: "kg", reps: 10, completed: false },
          { setNumber: 3, previousWeight: 32, weight: 34, unit: "kg", reps: 10, completed: false }
        ]
      },
      {
        exerciseId: "ex_183_standing_calf_raise",
        name: "Elevación de Talones de Pie (Pantorrilla)",
        muscleGroup: "calves",
        primaryMuscles: ["calves", "soleus"],
        secondaryMuscles: [],
        image: "https://images.unsplash.com/photo-1534438327276-14e5300c3a48?w=800&auto=format&fit=crop&q=80",
        video: "https://www.youtube.com/watch?v=-M4-G8p8fmc",
        restTime: 60,
        targetSetsReps: "4 SERIES × 12-15 REPS",
        notes: "Pausa isométrica de 2 segundos en la cúspide de la contracción.",
        isSupersetWithNext: false,
        sets: [
          { setNumber: 1, previousWeight: 50, weight: 60, unit: "kg", reps: 15, completed: false },
          { setNumber: 2, previousWeight: 60, weight: 70, unit: "kg", reps: 15, completed: false },
          { setNumber: 3, previousWeight: 70, weight: 75, unit: "kg", reps: 12, completed: false },
          { setNumber: 4, previousWeight: 75, weight: 80, unit: "kg", reps: 12, completed: false }
        ]
      }
    ]
  },
  {
    id: "routine_full_body",
    title: "Full Body • Potencia & Densidad",
    description: "Estímulo de cuerpo completo con movimientos multiarticulares pesados.",
    category: "Full Body",
    gymName: "Iron Temple Gym",
    coverImage: "https://images.unsplash.com/photo-1534438327276-14e5300c3a48?w=900&auto=format&fit=crop&q=80",
    createdAt: "2026-01-13T07:00:00.000Z",
    exercises: [
      {
        exerciseId: "ex_642_barbell_squat",
        name: "Sentadilla Trasera con Barra",
        muscleGroup: "legs",
        primaryMuscles: ["quads", "glutes"],
        secondaryMuscles: ["hamstrings"],
        image: "https://images.unsplash.com/photo-1434608519344-49d77a699e1d?w=800&auto=format&fit=crop&q=80",
        video: "https://www.youtube.com/watch?v=bEv6CCg2BC8",
        restTime: 120,
        targetSetsReps: "3 SERIES × 8 REPS",
        notes: "Movimiento dominante de rodilla y cadera.",
        isSupersetWithNext: false,
        sets: [
          { setNumber: 1, previousWeight: 80, weight: 85, unit: "kg", reps: 8, completed: false },
          { setNumber: 2, previousWeight: 85, weight: 90, unit: "kg", reps: 8, completed: false },
          { setNumber: 3, previousWeight: 90, weight: 95, unit: "kg", reps: 8, completed: false }
        ]
      },
      {
        exerciseId: "ex_113_barbell_bench_press",
        name: "Press de Banca Plano",
        muscleGroup: "chest",
        primaryMuscles: ["chest"],
        secondaryMuscles: ["triceps", "shoulders"],
        image: "https://images.unsplash.com/photo-1571019614242-c5c5dee9f50b?w=800&auto=format&fit=crop&q=80",
        video: "https://www.youtube.com/watch?v=rT7DgCr-3pg",
        restTime: 90,
        targetSetsReps: "3 SERIES × 8-10 REPS",
        notes: "Poder de empuje horizontal.",
        isSupersetWithNext: false,
        sets: [
          { setNumber: 1, previousWeight: 65, weight: 70, unit: "kg", reps: 10, completed: false },
          { setNumber: 2, previousWeight: 70, weight: 75, unit: "kg", reps: 8, completed: false },
          { setNumber: 3, previousWeight: 75, weight: 75, unit: "kg", reps: 8, completed: false }
        ]
      },
      {
        exerciseId: "ex_452_lat_pulldown",
        name: "Jalón al Pecho en Polea",
        muscleGroup: "back",
        primaryMuscles: ["lats"],
        secondaryMuscles: ["biceps"],
        image: "https://images.unsplash.com/photo-1581009146145-b5ef050c2e1e?w=800&auto=format&fit=crop&q=80",
        video: "https://www.youtube.com/watch?v=CAwf7n6Luuc",
        restTime: 90,
        targetSetsReps: "3 SERIES × 10 REPS",
        notes: "Tracción vertical completa.",
        isSupersetWithNext: false,
        sets: [
          { setNumber: 1, previousWeight: 55, weight: 60, unit: "kg", reps: 10, completed: false },
          { setNumber: 2, previousWeight: 60, weight: 65, unit: "kg", reps: 10, completed: false },
          { setNumber: 3, previousWeight: 65, weight: 65, unit: "kg", reps: 10, completed: false }
        ]
      }
    ]
  },
  {
    id: "routine_arms_shoulders",
    title: "Arms & Shoulders • Escultura 3D",
    description: "Aislamiento estricto de bíceps, tríceps y las tres cabezas del deltoides.",
    category: "Brazos & Hombros",
    gymName: "Iron Temple Gym",
    coverImage: "https://images.unsplash.com/photo-1581009146145-b5ef050c2e1e?w=900&auto=format&fit=crop&q=80",
    createdAt: "2026-01-14T18:00:00.000Z",
    exercises: [
      {
        exerciseId: "ex_647_standing_overhead_press",
        name: "Press Militar con Mancuernas",
        muscleGroup: "shoulders",
        primaryMuscles: ["shoulders"],
        secondaryMuscles: ["triceps"],
        image: "https://images.unsplash.com/photo-1541534741688-6078c6bfb5c5?w=800&auto=format&fit=crop&q=80",
        video: "https://www.youtube.com/watch?v=2yjwXTZQDDI",
        restTime: 75,
        targetSetsReps: "3 SERIES × 10 REPS",
        notes: "Rango completo hasta barbilla.",
        isSupersetWithNext: false,
        sets: [
          { setNumber: 1, previousWeight: 20, weight: 22, unit: "kg", reps: 10, completed: false },
          { setNumber: 2, previousWeight: 22, weight: 24, unit: "kg", reps: 10, completed: false },
          { setNumber: 3, previousWeight: 24, weight: 24, unit: "kg", reps: 8, completed: false }
        ]
      },
      {
        exerciseId: "ex_212_barbell_curl",
        name: "Curl de Bíceps con Barra EZ",
        muscleGroup: "arms",
        primaryMuscles: ["biceps"],
        secondaryMuscles: ["forearms"],
        image: "https://images.unsplash.com/photo-1581009146145-b5ef050c2e1e?w=800&auto=format&fit=crop&q=80",
        video: "https://www.youtube.com/watch?v=ykJmrZ5v0Oo",
        restTime: 60,
        targetSetsReps: "3 SERIES × 10-12 REPS",
        notes: "Supinación máxima y tensión constante.",
        isSupersetWithNext: true,
        sets: [
          { setNumber: 1, previousWeight: 25, weight: 27.5, unit: "kg", reps: 12, completed: false },
          { setNumber: 2, previousWeight: 27.5, weight: 30, unit: "kg", reps: 10, completed: false },
          { setNumber: 3, previousWeight: 30, weight: 32.5, unit: "kg", reps: 8, completed: false }
        ]
      },
      {
        exerciseId: "ex_701_triceps_pushdown",
        name: "Extensión de Tríceps Copa con Mancuerna",
        muscleGroup: "arms",
        primaryMuscles: ["triceps"],
        secondaryMuscles: [],
        image: "https://images.unsplash.com/photo-1581009146145-b5ef050c2e1e?w=800&auto=format&fit=crop&q=80",
        video: "https://www.youtube.com/watch?v=2-LAMcpzODU",
        restTime: 60,
        targetSetsReps: "3 SERIES × 10-12 REPS",
        notes: "Estiramiento profundo en cabeza larga.",
        isSupersetWithNext: false,
        sets: [
          { setNumber: 1, previousWeight: 26, weight: 28, unit: "kg", reps: 10, completed: false },
          { setNumber: 2, previousWeight: 28, weight: 30, unit: "kg", reps: 10, completed: false },
          { setNumber: 3, previousWeight: 30, weight: 32, unit: "kg", reps: 8, completed: false }
        ]
      }
    ]
  },
  {
    id: "routine_core_conditioning",
    title: "Core & Athleticism • Fuerza Funcional",
    description: "Estabilidad del núcleo, potencia del psoas y acondicionamiento metabólico.",
    category: "Core & Funcional",
    gymName: "Metropolis Fitness Club",
    coverImage: "https://images.unsplash.com/photo-1517838277536-f5f99be501cd?w=900&auto=format&fit=crop&q=80",
    createdAt: "2026-01-15T09:00:00.000Z",
    exercises: [
      {
        exerciseId: "ex_1_3_4_sit_up",
        name: "3/4 Sit-Up Abdominal Controlado",
        muscleGroup: "core",
        primaryMuscles: ["abs"],
        secondaryMuscles: ["obliques"],
        image: "https://images.unsplash.com/photo-1517836357463-d25dfeac3438?w=800&auto=format&fit=crop&q=80",
        video: "https://www.youtube.com/watch?v=wm47Swzn_98",
        restTime: 45,
        targetSetsReps: "4 SERIES × 15-20 REPS",
        notes: "Contracción sostenida de 1 segundo en el ápice.",
        isSupersetWithNext: false,
        sets: [
          { setNumber: 1, previousWeight: 0, weight: 0, unit: "kg", reps: 20, completed: false },
          { setNumber: 2, previousWeight: 0, weight: 0, unit: "kg", reps: 18, completed: false },
          { setNumber: 3, previousWeight: 0, weight: 0, unit: "kg", reps: 15, completed: false },
          { setNumber: 4, previousWeight: 0, weight: 0, unit: "kg", reps: 15, completed: false }
        ]
      },
      {
        exerciseId: "ex_4_ab_roller",
        name: "Rueda Abdominal (Ab Roller)",
        muscleGroup: "core",
        primaryMuscles: ["abs"],
        secondaryMuscles: ["shoulders", "lats"],
        image: "https://images.unsplash.com/photo-1517838277536-f5f99be501cd?w=800&auto=format&fit=crop&q=80",
        video: "https://www.youtube.com/watch?v=aEgyCi1J1qI",
        restTime: 60,
        targetSetsReps: "3 SERIES × 10-12 REPS",
        notes: "Retroversión pélvica durante toda la extensión.",
        isSupersetWithNext: false,
        sets: [
          { setNumber: 1, previousWeight: 0, weight: 0, unit: "kg", reps: 12, completed: false },
          { setNumber: 2, previousWeight: 0, weight: 0, unit: "kg", reps: 10, completed: false },
          { setNumber: 3, previousWeight: 0, weight: 0, unit: "kg", reps: 10, completed: false }
        ]
      }
    ]
  }
];
