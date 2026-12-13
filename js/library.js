// Kuratierte Übungen für Rücken und Core (mit deutschen Anleitungen und lokalen Bildern)
// plus fertige Programme. Bilder: free-exercise-db (gemeinfrei), Bird Dog: wger.de (CC-BY-SA).

const TRX = "TRX", MAT = "Gym mat", BW = "none (bodyweight exercise)", DB = "Dumbbell", CABLE = "Cable machine", BAR = "Pull-up bar";

// key, Ordner unter media/ex, Bilder, Namen, Kategorie, Muskeln, Hinweise
const raw = [
  // ---------- Mobilisieren und Dehnen ----------
  { key: "cat-cow", dir: "Cat_Stretch", n: "Cat-Cow", de: "Katzenbuckel (Katze-Kuh)", c: "Back", pm: ["ruecken"], sm: ["bauch"], eq: [MAT],
    cues: ["Vierfüßlerstand: Hände unter den Schultern, Knie unter der Hüfte.", "Ausatmen: Rücken rund machen, Kinn Richtung Brust, Bauchnabel einziehen.", "Einatmen: Rücken sanft durchhängen lassen, Blick nach vorn.", "Langsam bewegen, jede Position 2 bis 3 Sekunden."],
    tip: "Nur so weit bewegen, wie es angenehm ist." },
  { key: "pelvic-tilt", dir: "Pelvic_Tilt_Into_Bridge", n: "Pelvic Tilt", de: "Beckenkippen mit Brücke", c: "Back", pm: ["ruecken"], sm: ["gesaess", "bauch"], eq: [MAT],
    cues: ["Rückenlage, Knie angewinkelt, Füße hüftbreit aufgestellt.", "Becken nach hinten kippen: Der untere Rücken drückt flach auf den Boden.", "Dann das Gesäß leicht anheben, Wirbel für Wirbel.", "Langsam wieder abrollen."],
    tip: "Nicht ins Hohlkreuz drücken." },
  { key: "childs-pose", dir: "Childs_Pose", n: "Child's Pose", de: "Kindhaltung", c: "Back", pm: ["ruecken"], sm: [], eq: [MAT],
    cues: ["Aus dem Vierfüßlerstand das Gesäß Richtung Fersen schieben.", "Arme lang nach vorn, Stirn auf dem Boden ablegen.", "Tief in den Rücken atmen, Schultern locker lassen."],
    tip: "Bei Knieproblemen eine Decke unter die Knie legen oder auslassen." },
  { key: "knee-chest", dir: "One_Knee_To_Chest", n: "Knee to Chest", de: "Knie zur Brust", c: "Back", pm: ["ruecken"], sm: ["gesaess"], eq: [MAT],
    cues: ["Rückenlage, ein Bein bleibt gestreckt.", "Das andere Knie mit beiden Händen sanft zur Brust ziehen.", "Unterer Rücken bleibt am Boden, ruhig weiteratmen."] },
  { key: "hip-flexor", dir: "Kneeling_Hip_Flexor", n: "Kneeling Hip Flexor Stretch", de: "Hüftbeuger dehnen", c: "Legs", pm: ["quadrizeps"], sm: [], eq: [MAT],
    cues: ["Ein Knie auf der Matte, der andere Fuß steht vorn (Ausfallschritt).", "Becken leicht nach hinten kippen, Gesäß fest.", "Gewicht langsam nach vorn schieben, bis du vorn an der Hüfte des hinteren Beins einen Zug spürst."],
    tip: "Nicht ins Hohlkreuz fallen." },
  { key: "hamstring-stretch", dir: "Seated_Floor_Hamstring_Stretch", n: "Seated Hamstring Stretch", de: "Hintere Oberschenkel dehnen", c: "Legs", pm: ["beinbeuger"], sm: [], eq: [MAT],
    cues: ["Im Sitzen ein Bein gestreckt, den anderen Fuß an den Oberschenkel legen.", "Mit geradem Rücken aus der Hüfte nach vorn neigen, bis du hinten am Oberschenkel einen Zug spürst.", "Nicht wippen, ruhig atmen."] },

  // ---------- Core ----------
  { key: "dead-bug", dir: "Dead_Bug", n: "Dead Bug", de: "Dead Bug", c: "Abs", pm: ["bauch"], sm: [], eq: [MAT],
    cues: ["Rückenlage, Arme senkrecht nach oben, Hüfte und Knie 90° gebeugt.", "Unteren Rücken flach auf den Boden pressen und die Spannung die ganze Zeit halten.", "Gegenüberliegenden Arm und Bein langsam nach außen strecken, ohne den Boden zu berühren.", "Zurück zur Mitte, Seite wechseln. Beim Strecken ausatmen."],
    tip: "Wird der Rücken hohl, den Bewegungsradius verkleinern." },
  { key: "plank", dir: "Plank", thumb: 1, n: "Plank", de: "Unterarmstütz (Plank)", c: "Abs", pm: ["bauch"], sm: ["schultern"], eq: [MAT],
    cues: ["Unterarme unter den Schultern, Füße hüftbreit, Körper in einer geraden Linie.", "Bauch und Gesäß fest anspannen, Blick zum Boden, Nacken lang.", "Normal weiteratmen."],
    tip: "Nicht ins Hohlkreuz sinken, Becken nicht hochschieben. Zu schwer? Knie ablegen." },
  { key: "side-plank", dir: "Side_Bridge", n: "Side Plank", de: "Seitstütz", c: "Abs", pm: ["bauch"], sm: ["schultern"], eq: [MAT],
    cues: ["Seitlage, Unterarm unter der Schulter, Beine gestreckt übereinander.", "Hüfte anheben, bis Kopf, Rumpf und Beine eine Linie bilden.", "Zeit pro Seite, danach wechseln."],
    tip: "Leichter: unteres Knie abgelegt lassen." },
  { key: "bird-dog", dir: "Bird_Dog", frames: 1, credit: "wger.de (CC-BY-SA)", n: "Bird Dog", de: "Bird Dog (Vierfüßler-Heben)", c: "Back", pm: ["ruecken"], sm: ["gesaess", "bauch"], eq: [MAT],
    cues: ["Vierfüßlerstand, Hände unter den Schultern, Knie unter der Hüfte, Rücken gerade.", "Einen Arm und das gegenüberliegende Bein gleichzeitig lang nach vorn und hinten strecken.", "Zwei Sekunden halten, Hüfte bleibt waagerecht, dann kontrolliert zurück und wechseln."],
    tip: "Stell dir ein Glas Wasser auf deinem Rücken vor." },
  { key: "reverse-crunch", dir: "Reverse_Crunch", n: "Reverse Crunch", de: "Reverse Crunch", c: "Abs", pm: ["bauch"], sm: [], eq: [MAT],
    cues: ["Rückenlage, Arme neben dem Körper, Knie über der Hüfte angewinkelt.", "Becken langsam einrollen und die Knie Richtung Brust ziehen, das Gesäß hebt dabei leicht ab.", "Kontrolliert wieder absenken."],
    tip: "Kein Schwung aus den Beinen." },
  { key: "mountain-climbers", dir: "Mountain_Climbers", n: "Mountain Climbers", de: "Bergsteiger", c: "Abs", pm: ["bauch"], sm: ["schultern", "quadrizeps"], eq: [MAT],
    cues: ["Hochstütz auf den Händen, Körper gerade, Schultern über den Handgelenken.", "Abwechselnd ein Knie zügig Richtung Brust ziehen.", "Rumpf bleibt stabil, die Hüfte wandert nicht nach oben."],
    tip: "Tempo so wählen, dass die Haltung sauber bleibt." },
  { key: "russian-twist", dir: "Russian_Twist", n: "Russian Twist", de: "Russian Twist", c: "Abs", pm: ["bauch"], sm: [], eq: [MAT],
    cues: ["Auf dem Gesäß sitzen, Oberkörper leicht zurückgelehnt, Rücken gerade.", "Füße am Boden (leichter) oder angehoben, Hände vor der Brust.", "Oberkörper abwechselnd nach links und rechts drehen."],
    tip: "Die Drehung kommt aus dem Rumpf, nicht nur aus den Armen." },
  { key: "pallof-press", dir: "Pallof_Press", n: "Pallof Press", de: "Pallof Press", c: "Abs", pm: ["bauch"], sm: ["schultern"], eq: [CABLE],
    cues: ["Seitlich zum Kabelzug (oder Band) stehen, Griff mit beiden Händen vor der Brust.", "Arme nach vorn strecken, ohne dass der Zug den Rumpf eindreht.", "Kurz halten, zurück zur Brust. Dann die Seite wechseln."],
    tip: "Hüfte und Schultern bleiben gerade nach vorn gerichtet." },
  { key: "cable-crunch", dir: "Cable_Crunch", n: "Cable Crunch", de: "Crunch am Kabelzug (kniend)", c: "Abs", pm: ["bauch"], sm: [], eq: [CABLE],
    cues: ["Kniend vor dem hohen Kabelzug, Seil neben dem Kopf halten.", "Wirbelsäule einrollen, Ellbogen Richtung Oberschenkel.", "Die Bewegung kommt aus dem Bauch, nicht aus der Hüfte. Kontrolliert zurück."] },

  // ---------- Rücken ----------
  { key: "superman", dir: "Superman", n: "Superman", de: "Superman (Rückenheben)", c: "Back", pm: ["ruecken"], sm: ["gesaess"], eq: [MAT],
    cues: ["Bauchlage, Arme nach vorn gestreckt, Blick zum Boden.", "Arme, Brust und Beine gleichzeitig leicht anheben, Nacken lang lassen.", "Zwei Sekunden halten, langsam absenken."],
    tip: "Eine kleine Bewegung reicht. Nicht ins Hohlkreuz überstrecken." },
  { key: "back-extension", dir: "Hyperextensions_Back_Extensions", n: "Back Extension", de: "Rückenstrecker (Hyperextension-Bank)", c: "Back", pm: ["ruecken"], sm: ["gesaess", "beinbeuger"], eq: [],
    cues: ["Hüfte am Polster, Füße fixiert, Körper gerade, Arme vor der Brust verschränkt.", "Oberkörper kontrolliert absenken, dann bis in die gerade Linie anheben.", "Gesäß und unterer Rücken arbeiten zusammen."],
    tip: "Nicht darüber hinaus überstrecken." },
  { key: "glute-bridge", dir: "Butt_Lift_Bridge", n: "Glute Bridge", de: "Gesäßbrücke", c: "Legs", pm: ["gesaess"], sm: ["beinbeuger", "ruecken"], eq: [MAT],
    cues: ["Rückenlage, Füße hüftbreit nah am Gesäß aufgestellt.", "Über die Fersen die Hüfte anheben, bis Schulter, Hüfte und Knie eine Linie bilden.", "Oben ein bis zwei Sekunden das Gesäß anspannen, langsam absenken."] },
  { key: "single-leg-bridge", dir: "Single_Leg_Glute_Bridge", n: "Single Leg Glute Bridge", de: "Einbeinige Gesäßbrücke", c: "Legs", pm: ["gesaess"], sm: ["beinbeuger", "ruecken", "bauch"], eq: [MAT],
    cues: ["Rückenlage, ein Fuß aufgestellt, das andere Bein gestreckt in der Luft.", "Mit dem Standbein die Hüfte anheben, Becken bleibt waagerecht.", "Langsam absenken, danach die Seite wechseln."],
    tip: "Zu schwer? Erst die normale Gesäßbrücke." },
  { key: "db-row", dir: "Bent_Over_Two-Dumbbell_Row", n: "Bent Over Dumbbell Row", de: "Vorgebeugtes Rudern (Kurzhanteln)", c: "Back", pm: ["ruecken"], sm: ["bizeps"], eq: [DB],
    cues: ["Hüfte nach hinten schieben, Oberkörper etwa 45° vorgeneigt, Rücken gerade, Knie leicht gebeugt.", "Die Hanteln Richtung Hüfte ziehen, Schulterblätter zusammen.", "Kontrolliert absenken."],
    tip: "Rücken nicht rund machen. Lieber leichter." },
  { key: "one-arm-row", dir: "One-Arm_Dumbbell_Row", n: "One-Arm Dumbbell Row", de: "Einarmiges Rudern (Kurzhantel)", c: "Back", pm: ["ruecken"], sm: ["bizeps"], eq: [DB, "Bench"],
    cues: ["Eine Hand und ein Knie auf einer Bank (oder Hand am Oberschenkel abstützen), Rücken gerade.", "Hantel zur Hüfte ziehen, Ellbogen nah am Körper.", "Oben das Schulterblatt zurückziehen, langsam absenken."] },
  { key: "reverse-fly", dir: "Reverse_Flyes", n: "Reverse Fly", de: "Reverse Fly (hintere Schulter)", c: "Shoulders", pm: ["schultern"], sm: ["ruecken"], eq: [DB],
    cues: ["Vorgebeugt, Rücken gerade, Hanteln hängen unter den Schultern.", "Arme mit leicht gebeugten Ellbogen seitlich bis auf Schulterhöhe heben.", "Schulterblätter zusammenziehen, langsam absenken."],
    tip: "Leichtes Gewicht, kein Schwung." },
  { key: "db-rdl", dir: "Stiff-Legged_Dumbbell_Deadlift", n: "Dumbbell Romanian Deadlift", de: "Rumänisches Kreuzheben (Kurzhanteln)", c: "Legs", pm: ["beinbeuger"], sm: ["gesaess", "ruecken"], eq: [DB],
    cues: ["Hüftbreit stehen, Hanteln vor den Oberschenkeln, Knie leicht gebeugt.", "Hüfte nach hinten schieben und die Hanteln nah am Körper absenken, Rücken bleibt gerade.", "Über die Hüfte wieder aufrichten, Gesäß anspannen."],
    tip: "Lieber weniger tief als mit rundem Rücken." },
  { key: "inverted-row", dir: "Inverted_Row", n: "Inverted Row", de: "Umgekehrtes Rudern", c: "Back", pm: ["ruecken"], sm: ["bizeps"], eq: [BAR],
    cues: ["Stange auf Hüfthöhe (Rack, Smith-Maschine oder TRX), unter der Stange liegen, Körper gerade.", "Brust zur Stange ziehen, Schulterblätter zusammen.", "Kontrolliert absenken."],
    tip: "Leichter: Knie anwinkeln." },
  { key: "cable-row", dir: "Seated_Cable_Rows", n: "Seated Cable Row", de: "Rudern am Kabelzug (sitzend)", c: "Back", pm: ["ruecken"], sm: ["bizeps"], eq: [CABLE],
    cues: ["Aufrecht sitzen, Füße fest, Knie leicht gebeugt.", "Den Griff zum Bauchnabel ziehen, Schulterblätter zusammen, Ellbogen eng am Körper.", "Langsam zurück, der Oberkörper schwingt nicht mit."] },
  { key: "lat-pulldown", dir: "Wide-Grip_Lat_Pulldown", n: "Lat Pulldown", de: "Latzug", c: "Back", pm: ["ruecken"], sm: ["bizeps"], eq: [CABLE],
    cues: ["Griff etwas weiter als schulterbreit, Oberschenkel unter dem Polster.", "Leicht zurücklehnen, die Stange zur oberen Brust ziehen, Ellbogen nach unten.", "Kontrolliert nach oben lassen, Schultern nicht hochziehen."] },
  { key: "straight-arm", dir: "Straight-Arm_Pulldown", n: "Straight-Arm Pulldown", de: "Latzug mit gestreckten Armen", c: "Back", pm: ["ruecken"], sm: ["bauch"], eq: [CABLE],
    cues: ["Leicht vorgebeugt, Arme fast gestreckt am hohen Zug.", "Die Stange in einem Bogen zu den Oberschenkeln drücken, Ellbogen bleiben leicht gebeugt.", "Spannung im seitlichen Rücken spüren, langsam zurück."] },
  { key: "face-pull", dir: "Face_Pull", n: "Face Pull", de: "Face Pull", c: "Shoulders", pm: ["schultern"], sm: ["ruecken"], eq: [CABLE],
    cues: ["Seil am hohen Zug auf Gesichtshöhe, einen Schritt zurücktreten.", "Das Seil Richtung Stirn ziehen, Hände auseinander, Ellbogen hoch.", "Schulterblätter zusammen, kurz halten, langsam zurück."],
    tip: "Gut für Haltung und hintere Schulter." },
  { key: "farmers-walk", dir: "Farmers_Walk", n: "Farmer's Walk", de: "Farmer's Walk (Gehen mit Gewicht)", c: "Back", pm: ["ruecken"], sm: ["bauch", "schultern"], eq: [DB],
    cues: ["Zwei Kurzhanteln halten, aufrecht stehen, Schultern nach hinten unten.", "Kleine, feste Schritte gehen, Rumpf angespannt.", "Nicht zur Seite kippen. Nach der Zeit die Hanteln kontrolliert abstellen."] },
  // ---------- TRX / Schlingentrainer ----------
  { key: "trx-row", dir: "Suspended_Row", n: "TRX Row", de: "TRX-Rudern", c: "Back", pm: ["ruecken"], sm: ["bizeps", "schultern"], eq: [TRX],
    cues: ["Griffe auf Brusthöhe einstellen, Arme gestreckt, nach hinten lehnen. Körper bildet eine gerade Linie.", "Brust zu den Händen ziehen, Ellbogen eng am Körper, Schulterblätter zusammen.", "Kontrolliert zurück, Bauch und Gesäß bleiben angespannt."],
    tip: "Schwerer: Füße weiter nach vorn setzen, der Körper liegt flacher." },
  { key: "trx-row-flat", dir: "Inverted_Row_with_Straps", n: "TRX Inverted Row", de: "TRX-Rudern waagerecht", c: "Back", pm: ["ruecken"], sm: ["bizeps", "bauch"], eq: [TRX],
    cues: ["Unter den Griffen auf den Rücken legen, Fersen am Boden, Körper gerade wie ein Brett.", "Brust zu den Händen ziehen, Schulterblätter zusammen.", "Pause oben, dann kontrolliert absenken. Hüfte nicht durchhängen lassen."],
    tip: "Zu schwer? Knie anwinkeln oder steiler stehen." },
  { key: "trx-fallout", dir: "Suspended_Fallout", n: "TRX Fallout", de: "TRX Fallout (Rollout)", c: "Abs", pm: ["bauch"], sm: ["schultern", "ruecken"], eq: [TRX],
    cues: ["Griffe unterhalb der Hüfte, in den Stütz lehnen, Arme gestreckt.", "Körper gerade halten und die Arme nach vorn oben über den Kopf wandern lassen, bis die Spannung hoch ist.", "Mit Bauchkraft zurückziehen. Nicht ins Hohlkreuz fallen."],
    tip: "Je weiter du dich nach vorn lehnst, desto schwerer wird es." },
  { key: "trx-knee-tuck", dir: "Suspended_Reverse_Crunch", n: "TRX Knee Tuck", de: "TRX Knie-Anzug im Stütz", c: "Abs", pm: ["bauch"], sm: ["schultern"], eq: [TRX],
    cues: ["Liegestützposition, Füße in den Schlaufen, Körper gerade, Hüfte nicht durchhängen.", "Knie zur Brust ziehen und dabei das Becken leicht einrollen.", "Kontrolliert zurück in die gestreckte Position."],
    tip: "Arme stabil halten, die Bewegung kommt aus dem Bauch." },
  { key: "trx-y-fly", dir: "", frames: 0, n: "TRX Y-Fly", de: "TRX Y-Fly", c: "Back", pm: ["ruecken", "schultern"], sm: [], eq: [TRX],
    cues: ["Griffe fassen, nach hinten lehnen, Arme gestreckt vor dem Körper, Körper gerade.", "Arme in einer Y-Form schräg nach oben außen ziehen, Daumen zeigen nach oben, Schulterblätter zusammen.", "Langsam zurück. Bauch und Gesäß bleiben angespannt."],
    tip: "Zu schwer? Steiler stehen, näher am Anker." },
  { key: "trx-face-pull", dir: "", frames: 0, n: "TRX Face Pull", de: "TRX Face Pull (T-Fly)", c: "Back", pm: ["schultern", "ruecken"], sm: [], eq: [TRX],
    cues: ["Griffe auf Brusthöhe, nach hinten lehnen, Arme gestreckt.", "Ellbogen hoch und nach außen führen, Griffe Richtung Stirn ziehen.", "Schulterblätter zusammen, kurz halten, langsam zurück."],
    tip: "Gut gegen Rundrücken und für die hintere Schulter." },
  { key: "trx-ham-curl", dir: "", frames: 0, n: "TRX Hamstring Curl", de: "TRX Beinbeuger (Rückenlage)", c: "Legs", pm: ["beinbeuger"], sm: ["gesaess", "ruecken"], eq: [TRX],
    cues: ["Rückenlage, Fersen in den Schlaufen, Hüfte angehoben (Brücke), Arme am Boden.", "Fersen zum Gesäß ziehen, die Hüfte bleibt dabei oben.", "Langsam wieder strecken, ohne die Hüfte abzusenken."],
    tip: "Zu schwer? Erst nur die Brücke halten." },
];

export const LIB = raw.map((x) => ({
  id: "k-" + x.key, n: x.n, de: x.de, c: x.c, pm: x.pm, sm: x.sm || [], eq: x.eq || [],
  d: x.cues.join("\n"), cues: x.cues, tip: x.tip || "",
  img: Array.from({ length: x.frames ?? 2 }, (_, i) => `media/ex/${x.dir}/${i}.jpg`),
  thumb: x.thumb || 0, src: "lib", lib: true, credit: x.credit || "free-exercise-db (gemeinfrei)",
}));
const byId = new Map(LIB.map((e) => [e.id, e]));
export const libEx = (id) => byId.get(id);

// ---------- Programme ----------
// Einträge: k = Schlüssel der Übung, sets, reps oder sec, perSide (links/rechts), alt (wechselnd), rest = Pause in Sekunden
const W = [
  { k: "cat-cow", sets: 2, reps: 10, rest: 10 },
  { k: "pelvic-tilt", sets: 2, reps: 10, rest: 10 },
  { k: "bird-dog", sets: 2, reps: 8, alt: true, rest: 20 },
];
const COOL = [
  { k: "childs-pose", sets: 1, sec: 60 },
  { k: "knee-chest", sets: 1, sec: 30, perSide: true, rest: 5 },
  { k: "hip-flexor", sets: 1, sec: 30, perSide: true, rest: 5 },
  { k: "hamstring-stretch", sets: 1, sec: 30, perSide: true, rest: 5 },
];

export const PROGRAMS = [
  {
    id: "ruecken-studio", name: "Rücken Studio", level: "Mittel", equip: "Kabelzug, Rückenstrecker, TRX, Kurzhanteln", cover: "k-cable-row",
    desc: "Rückenkraft im Studio: Latzug und Rudern am Kabel, TRX für die hintere Schulter, Rückenstrecker und rumänisches Kreuzheben.",
    blocks: [
      { name: "Aufwärmen", items: W },
      { name: "Rücken", items: [
        { k: "lat-pulldown", sets: 3, reps: 12, rest: 50 },
        { k: "cable-row", sets: 3, reps: 12, rest: 50 },
        { k: "trx-row", sets: 3, reps: 12, rest: 45 },
        { k: "trx-y-fly", sets: 3, reps: 10, rest: 45 },
        { k: "face-pull", sets: 3, reps: 15, rest: 40 },
        { k: "back-extension", sets: 3, reps: 12, rest: 50 },
        { k: "db-rdl", sets: 3, reps: 10, rest: 60 },
        { k: "single-leg-bridge", sets: 2, reps: 8, perSide: true, rest: 30 },
      ] },
      { name: "Abkühlen", items: COOL },
    ],
  },
  {
    id: "core-studio", name: "Core Studio", level: "Mittel", equip: "Kabelzug, TRX, Matte", cover: "k-trx-fallout",
    desc: "Rumpfstabilität mit Kabelzug und TRX: Anti-Rotation, Fallout, Planks und Seitstütz.",
    blocks: [
      { name: "Aufwärmen", items: W },
      { name: "Core", items: [
        { k: "pallof-press", sets: 3, reps: 10, perSide: true, rest: 30 },
        { k: "cable-crunch", sets: 3, reps: 12, rest: 45 },
        { k: "trx-fallout", sets: 3, reps: 10, rest: 45 },
        { k: "trx-knee-tuck", sets: 3, reps: 10, rest: 45 },
        { k: "dead-bug", sets: 3, reps: 10, alt: true, rest: 40 },
        { k: "plank", sets: 3, sec: 45, rest: 45 },
        { k: "side-plank", sets: 3, sec: 30, perSide: true, rest: 30 },
        { k: "mountain-climbers", sets: 3, sec: 30, rest: 40 },
        { k: "russian-twist", sets: 3, reps: 20, alt: true, rest: 40 },
      ] },
      { name: "Abkühlen", items: COOL },
    ],
  },
  {
    id: "ruecken-core-trx", name: "Rücken & Core TRX", level: "Fortgeschritten", equip: "TRX, Matte", cover: "k-trx-row",
    desc: "Ein Programm komplett am Schlingentrainer: Rudern, Y-Fly, Face Pull, Beinbeuger, Fallout und Knie-Anzug, dazu Planks.",
    blocks: [
      { name: "Aufwärmen", items: W },
      { name: "Rücken", items: [
        { k: "trx-row", sets: 3, reps: 12, rest: 45 },
        { k: "trx-row-flat", sets: 3, reps: 10, rest: 50 },
        { k: "trx-y-fly", sets: 3, reps: 10, rest: 45 },
        { k: "trx-face-pull", sets: 3, reps: 12, rest: 40 },
        { k: "trx-ham-curl", sets: 3, reps: 10, rest: 45 },
      ] },
      { name: "Core", items: [
        { k: "trx-fallout", sets: 3, reps: 10, rest: 45 },
        { k: "trx-knee-tuck", sets: 3, reps: 10, rest: 45 },
        { k: "plank", sets: 3, sec: 45, rest: 40 },
        { k: "side-plank", sets: 3, sec: 30, perSide: true, rest: 30 },
        { k: "dead-bug", sets: 2, reps: 10, alt: true, rest: 35 },
      ] },
      { name: "Abkühlen", items: COOL },
    ],
  },
  {
    id: "ruecken-core-studio", name: "Rücken & Core Studio", level: "Mittel", equip: "Kabelzug, Rückenstrecker, TRX, Kurzhanteln", cover: "k-lat-pulldown",
    desc: "Das volle Programm im Studio, etwa 60 Minuten: Rücken an Kabelzug, TRX und Rückenstrecker, danach Core.",
    blocks: [
      { name: "Aufwärmen", items: W },
      { name: "Rücken", items: [
        { k: "lat-pulldown", sets: 3, reps: 12, rest: 50 },
        { k: "cable-row", sets: 3, reps: 12, rest: 50 },
        { k: "trx-row", sets: 3, reps: 12, rest: 45 },
        { k: "trx-y-fly", sets: 2, reps: 10, rest: 40 },
        { k: "back-extension", sets: 3, reps: 12, rest: 50 },
        { k: "db-rdl", sets: 3, reps: 10, rest: 55 },
      ] },
      { name: "Core", items: [
        { k: "pallof-press", sets: 3, reps: 10, perSide: true, rest: 30 },
        { k: "trx-fallout", sets: 3, reps: 10, rest: 45 },
        { k: "trx-knee-tuck", sets: 2, reps: 10, rest: 40 },
        { k: "plank", sets: 3, sec: 45, rest: 40 },
        { k: "side-plank", sets: 2, sec: 30, perSide: true, rest: 30 },
      ] },
      { name: "Abkühlen", items: COOL },
    ],
  },
];
export const getProgram = (id) => PROGRAMS.find((p) => p.id === id);

// Programm in einzelne Schritte zerlegen: Arbeit und Pause im Wechsel
export function buildSteps(prog) {
  const items = prog.blocks.flatMap((b) => b.items.map((it) => ({ ...it, block: b.name })));
  const steps = [];
  items.forEach((it, ei) => {
    for (let s = 1; s <= it.sets; s++) {
      const sides = it.perSide ? ["links", "rechts"] : [null];
      sides.forEach((side, si) => {
        steps.push({
          type: "work", exId: "k-" + it.k, ei, total: items.length, block: it.block,
          set: s, sets: it.sets, side, sec: it.sec, reps: it.reps, alt: !!it.alt, perSide: !!it.perSide,
        });
        const last = ei === items.length - 1 && s === it.sets && si === sides.length - 1;
        if (!last) {
          const change = it.perSide && si === 0;
          steps.push({ type: "rest", dur: change ? 8 : it.rest ?? 30, change });
        }
      });
    }
  });
  return steps;
}

// geschätzte Dauer in Minuten (Wiederholungen ca. 3,5 s, plus 3 s je Satz für Antippen)
export function progMinutes(prog) {
  const s = buildSteps(prog).reduce((a, st) => a + (st.type === "rest" ? st.dur : (st.sec ?? st.reps * 3.5) + 3), 0);
  return Math.round(s / 60);
}
export const progExerciseCount = (prog) => prog.blocks.reduce((a, b) => a + b.items.length, 0);
