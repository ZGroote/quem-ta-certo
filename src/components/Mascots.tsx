// Rubber-hose cast drawn in SVG: one judge (expression per persona) and six playable characters
// (shared rig: body + hose arms/legs + face; the mood swaps eyes, mouth and arm pose).
import Svg, { Circle, Ellipse, G, Path, Rect } from "react-native-svg";
import { Pressable, Text, View } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { colors, fonts, radius } from "@/lib/theme";
import { asCharacter, CHARACTERS, type CharacterId, type JudgeId } from "@/lib/types";

const INK = colors.border;
const PAPER = colors.card;
const ink = { stroke: INK, strokeWidth: 4, strokeLinecap: "round" as const, fill: "none" };

// ---------------- Judge ----------------

function Wig() {
  return (
    <G stroke={INK} strokeWidth={4} fill={PAPER}>
      <Circle cx={28} cy={44} r={14} /><Circle cx={22} cy={66} r={13} /><Circle cx={27} cy={86} r={12} />
      <Circle cx={104} cy={44} r={14} /><Circle cx={110} cy={66} r={13} /><Circle cx={105} cy={86} r={12} />
      <Circle cx={44} cy={26} r={14} /><Circle cx={66} cy={20} r={15} /><Circle cx={88} cy={26} r={14} />
      <Ellipse cx={66} cy={64} rx={32} ry={36} fill={colors.skin} />
    </G>
  );
}
const Cheeks = ({ y = 76 }: { y?: number }) => (
  <>
    <Circle cx={44} cy={y} r={5} fill={colors.sideA} />
    <Circle cx={88} cy={y} r={5} fill={colors.sideA} />
  </>
);
const PieEye = ({ x, y = 60 }: { x: number; y?: number }) => (
  <>
    <Ellipse cx={x} cy={y} rx={6} ry={10} fill={INK} />
    <Path d={`M${x} ${y - 8} L${x + 4} ${y - 2} L${x} ${y} Z`} fill={PAPER} />
  </>
);

function JudgeFace({ judge }: { judge: JudgeId }) {
  switch (judge) {
    case "engracado":
      return (
        <>
          <Path d="M46 60 Q54 52 62 60 M70 60 Q78 52 86 60" {...ink} strokeWidth={4.5} />
          <Path d="M48 78 Q66 104 84 78 Z" fill={INK} />
          <Path d="M56 88 Q66 96 76 88" fill={colors.sideA} />
          <Cheeks y={74} />
        </>
      );
    case "serio":
      return (
        <>
          <Ellipse cx={54} cy={62} rx={6} ry={8} fill={INK} /><Ellipse cx={78} cy={62} rx={6} ry={8} fill={INK} />
          <Path d="M44 49 L62 49 M70 49 L88 49" {...ink} strokeWidth={5} />
          <Path d="M54 86 L78 86" {...ink} strokeWidth={5} />
        </>
      );
    case "sem-filtro":
      return (
        <>
          <Ellipse cx={54} cy={62} rx={6} ry={8} fill={INK} /><Ellipse cx={78} cy={62} rx={6} ry={8} fill={INK} />
          <Path d="M44 46 L60 54 M88 46 L72 54" {...ink} strokeWidth={5} />
          <Path d="M52 86 L80 86" {...ink} strokeWidth={5} />
        </>
      );
    case "dramatico":
      return (
        <>
          <Ellipse cx={54} cy={58} rx={6} ry={10} fill={INK} /><Ellipse cx={78} cy={58} rx={6} ry={10} fill={INK} />
          <Path d="M44 48 L58 42 M88 48 L74 42" {...ink} />
          <Ellipse cx={66} cy={86} rx={8} ry={10} fill={INK} />
          <Path d="M84 70 Q88 78 84 82 Q80 78 84 70 Z" fill={colors.sideB} stroke={INK} strokeWidth={2} />
        </>
      );
    case "romantico":
      return (
        <>
          <Path d="M54 66 C44 58 48 48 54 55 C60 48 64 58 54 66 Z" fill={colors.sideA} stroke={INK} strokeWidth={2.5} />
          <Path d="M78 66 C68 58 72 48 78 55 C84 48 88 58 78 66 Z" fill={colors.sideA} stroke={INK} strokeWidth={2.5} />
          <Path d="M50 80 Q66 96 82 80" {...ink} />
        </>
      );
    case "sarcastico":
      return (
        <>
          <Circle cx={54} cy={62} r={7} fill={PAPER} stroke={INK} strokeWidth={3} />
          <Circle cx={78} cy={62} r={7} fill={PAPER} stroke={INK} strokeWidth={3} />
          <Circle cx={55} cy={57} r={3} fill={INK} /><Circle cx={79} cy={57} r={3} fill={INK} />
          <Path d="M45 60 L63 60 M69 60 L87 60" {...ink} />
          <Path d="M54 86 Q70 87 80 79" {...ink} />
        </>
      );
    default: // brasileiro: the "debochado" wink
      return (
        <>
          <PieEye x={54} />
          <Path d="M70 62 Q78 54 86 62" {...ink} />
          <Path d="M70 46 Q80 40 88 46" {...ink} />
          <Path d="M52 82 Q66 92 82 78" {...ink} />
          <Cheeks />
        </>
      );
  }
}

/** Judge mascot. `full` adds the robe and gavel (hero use). */
export function Judge({ judge = "brasileiro", size = 96, full }: { judge?: JudgeId; size?: number; full?: boolean }) {
  return (
    <Svg width={size} height={size * (full ? 150 / 145 : 125 / 132)} viewBox={full ? "0 0 145 150" : "0 0 132 125"}>
      {full && <Path d="M30 150 L40 100 Q66 88 92 100 L102 150 Z" fill={INK} />}
      {full && <Path d="M58 98 L66 112 L74 98 Z" fill={PAPER} />}
      <Wig />
      <JudgeFace judge={judge} />
      {full && (
        <>
          <G transform="rotate(-30 112 112)">
            <Rect x={104} y={96} width={34} height={16} rx={4} fill={colors.bg} stroke={INK} strokeWidth={4} />
            <Rect x={118} y={112} width={6} height={30} fill={INK} />
          </G>
          <Circle cx={108} cy={128} r={10} fill={PAPER} stroke={INK} strokeWidth={4} />
        </>
      )}
    </Svg>
  );
}

// ---------------- Playable characters ----------------

export type Mood = "idle" | "happy" | "ecstatic" | "meh" | "sad" | "crushed" | "nervous";

export const CHARACTER_COLOR: Record<CharacterId, string> = {
  malandro: colors.sideB,
  esquentado: colors.sideA,
  santinho: PAPER,
  tantofaz: colors.win,
  emocionado: "#FF9EC0",
  deboa: "#FFB547",
};

const ARMS: Record<"idle" | "up" | "down" | "face", { l: string; r: string; gl: [number, number]; gr: [number, number] }> = {
  idle: { l: "M26 72 Q12 86 18 100", r: "M94 72 Q108 86 102 100", gl: [18, 100], gr: [102, 100] },
  up: { l: "M28 62 Q10 46 14 26", r: "M92 62 Q110 46 106 26", gl: [14, 26], gr: [106, 26] },
  down: { l: "M28 78 Q22 94 28 108", r: "M92 78 Q98 94 92 108", gl: [28, 108], gr: [92, 108] },
  face: { l: "M28 74 Q30 94 42 86", r: "M92 74 Q90 94 78 86", gl: [42, 86], gr: [78, 86] },
};
const POSE: Record<Mood, keyof typeof ARMS> = {
  idle: "idle", meh: "idle", happy: "up", ecstatic: "up", sad: "down", crushed: "down", nervous: "face",
};

function Eyes({ mood, big }: { mood: Mood; big?: boolean }) {
  switch (mood) {
    case "happy":
    case "ecstatic":
      return <Path d="M42 64 Q48 56 54 64 M66 64 Q72 56 78 64" {...ink} strokeWidth={4.5} />;
    case "crushed":
      return <Path d="M43 57 L53 67 M53 57 L43 67 M67 57 L77 67 M77 57 L67 67" {...ink} />;
    case "nervous":
      return <><Circle cx={48} cy={62} r={4} fill={INK} /><Circle cx={72} cy={62} r={4} fill={INK} /></>;
    case "sad":
      return (
        <>
          <Ellipse cx={48} cy={64} rx={4.5} ry={7} fill={INK} /><Ellipse cx={72} cy={64} rx={4.5} ry={7} fill={INK} />
          <Path d="M41 55 L54 51 M79 55 L66 51" {...ink} />
        </>
      );
    default: {
      const rx = big ? 6.5 : 5, ry = big ? 9.5 : 8;
      return (
        <>
          <Ellipse cx={48} cy={62} rx={rx} ry={ry} fill={INK} /><Ellipse cx={72} cy={62} rx={rx} ry={ry} fill={INK} />
          <Path d="M48 55 L51 60 L48 62 Z M72 55 L75 60 L72 62 Z" fill={PAPER} />
        </>
      );
    }
  }
}

const MOUTH: Record<Mood, string> = {
  idle: "M50 80 Q60 88 70 80",
  happy: "",
  ecstatic: "",
  meh: "M50 84 L70 84",
  sad: "M50 89 Q60 81 70 89",
  crushed: "M46 88 Q51 83 56 88 Q61 93 66 88 Q71 83 76 88",
  nervous: "M48 86 L53 82 L58 86 L63 82 L68 86 L72 82",
};
function Mouth({ mood, smirk }: { mood: Mood; smirk?: boolean }) {
  if (mood === "happy" || mood === "ecstatic") {
    const d = mood === "happy" ? "M48 78 Q60 96 72 78 Z" : "M44 76 Q60 106 76 76 Z";
    return <><Path d={d} fill={INK} /><Path d={mood === "happy" ? "M54 87 Q60 92 66 87" : "M52 92 Q60 99 68 92"} fill={colors.sideA} /></>;
  }
  return <Path d={smirk && mood === "idle" ? "M50 82 Q62 86 72 76" : MOUTH[mood]} {...ink} />;
}

function Body({ id }: { id: CharacterId }) {
  const fill = CHARACTER_COLOR[id];
  if (id === "emocionado") {
    return (
      <Path
        d="M60 46 C60 26 22 22 24 56 C26 84 52 100 60 116 C68 100 94 84 96 56 C98 22 60 26 60 46 Z"
        fill={fill} stroke={INK} strokeWidth={4} strokeLinejoin="round"
      />
    );
  }
  if (id === "malandro") return <Rect x={26} y={28} width={68} height={86} rx={30} fill={fill} stroke={INK} strokeWidth={4} />;
  return <Ellipse cx={60} cy={70} rx={id === "esquentado" ? 37 : 35} ry={44} fill={fill} stroke={INK} strokeWidth={4} />;
}

/** Above the body (hats, horns, halo). */
function Headwear({ id }: { id: CharacterId }) {
  switch (id) {
    case "malandro":
      return <><Path d="M28 42 Q60 8 92 42 Z" fill={INK} /><Path d="M86 40 L108 44" {...ink} strokeWidth={6} /></>;
    case "esquentado":
      return <Path d="M38 34 L30 10 L50 28 Z M82 34 L90 10 L70 28 Z" fill={INK} stroke={INK} strokeWidth={3} strokeLinejoin="round" />;
    case "santinho":
      return (
        <>
          <Ellipse cx={60} cy={13} rx={22} ry={6} fill="none" stroke={INK} strokeWidth={8} />
          <Ellipse cx={60} cy={13} rx={22} ry={6} fill="none" stroke={colors.bg} strokeWidth={3} />
        </>
      );
    case "tantofaz":
      return <Path d="M50 30 Q54 14 60 27 Q66 12 70 30" {...ink} />;
    default:
      return null;
  }
}

/** Over the face (glasses, lids, angry brows, tears). */
function FaceExtras({ id, mood }: { id: CharacterId; mood: Mood }) {
  const out: React.ReactNode[] = [];
  if (id === "deboa") {
    out.push(
      <G key="g">
        <Rect x={37} y={54} width={21} height={14} rx={5} fill={INK} />
        <Rect x={62} y={54} width={21} height={14} rx={5} fill={INK} />
        <Path d="M58 59 L62 59 M37 58 L28 55 M83 58 L92 55" {...ink} strokeWidth={3} />
        <Path d="M41 57 L47 57" stroke={PAPER} strokeWidth={2.5} strokeLinecap="round" />
      </G>,
    );
  }
  if (id === "tantofaz" && (mood === "idle" || mood === "meh")) {
    out.push(<Path key="l" d="M40 59 L56 59 M64 59 L80 59" {...ink} strokeWidth={5} />);
  }
  if (id === "esquentado" && (mood === "idle" || mood === "meh")) {
    out.push(<Path key="b" d="M40 50 L54 56 M80 50 L66 56" {...ink} strokeWidth={5} />);
  }
  if (mood === "sad" || (id === "emocionado" && mood !== "happy" && mood !== "ecstatic")) {
    out.push(<Path key="t" d="M78 70 Q83 79 78 84 Q73 79 78 70 Z" fill={colors.sideB} stroke={INK} strokeWidth={2} />);
  }
  if (mood === "nervous") {
    out.push(<Path key="s" d="M92 34 Q97 43 92 48 Q87 43 92 34 Z" fill={PAPER} stroke={INK} strokeWidth={2} />);
  }
  return <>{out}</>;
}

/** A playable character. `flip` mirrors it (side B faces left). */
export function Character({ id, mood = "idle", size = 110, flip }: { id: CharacterId; mood?: Mood; size?: number; flip?: boolean }) {
  const arms = ARMS[POSE[mood]];
  const hideEyes = id === "deboa";
  return (
    <Svg width={size} height={(size * 150) / 120} viewBox="0 0 120 150">
      <G transform={flip ? "translate(120 0) scale(-1 1)" : undefined}>
        <Path d="M50 112 Q48 128 44 138 M70 112 Q72 128 76 138" {...ink} strokeWidth={5} />
        <Ellipse cx={40} cy={141} rx={11} ry={6} fill={INK} />
        <Ellipse cx={80} cy={141} rx={11} ry={6} fill={INK} />
        <Path d={arms.l} {...ink} strokeWidth={5} />
        <Path d={arms.r} {...ink} strokeWidth={5} />
        <Body id={id} />
        <Headwear id={id} />
        {!hideEyes && <Eyes mood={mood} big={id === "santinho"} />}
        <Circle cx={38} cy={76} r={5} fill={id === "esquentado" ? "#C0342A" : colors.sideA} opacity={0.85} />
        <Circle cx={82} cy={76} r={5} fill={id === "esquentado" ? "#C0342A" : colors.sideA} opacity={0.85} />
        <Mouth mood={mood} smirk={id === "malandro" || id === "deboa"} />
        <FaceExtras id={id} mood={mood} />
        <Circle cx={arms.gl[0]} cy={arms.gl[1]} r={7} fill={PAPER} stroke={INK} strokeWidth={3} />
        <Circle cx={arms.gr[0]} cy={arms.gr[1]} r={7} fill={PAPER} stroke={INK} strokeWidth={3} />
      </G>
    </Svg>
  );
}

// ---------------- Picker ----------------

const PREF_KEY = "qtc:personagem";
/** Last character this device picked (default for the next case). */
export const loadPreferredCharacter = () => AsyncStorage.getItem(PREF_KEY).then(asCharacter).catch(() => null);
const savePreferredCharacter = (id: CharacterId) => AsyncStorage.setItem(PREF_KEY, id).catch(() => {});

export function CharacterPicker({ value, onChange, remember }: { value: CharacterId; onChange: (id: CharacterId) => void; remember?: boolean }) {
  return (
    <View style={{ flexDirection: "row", gap: 6 }}>
      {CHARACTERS.map((ch) => {
        const on = ch.id === value;
        return (
          <Pressable
            key={ch.id}
            accessibilityRole="radio"
            accessibilityState={{ checked: on }}
            accessibilityLabel={`${ch.label}: ${ch.desc}`}
            onPress={() => {
              onChange(ch.id);
              if (remember) void savePreferredCharacter(ch.id);
            }}
            style={{
              flex: 1,
              alignItems: "center",
              paddingVertical: 6,
              borderRadius: radius.md,
              borderWidth: 2,
              borderColor: on ? INK : "transparent",
              backgroundColor: on ? PAPER : "transparent",
            }}
          >
            <Character id={ch.id} mood={on ? "happy" : "idle"} size={40} />
            <Text numberOfLines={1} style={{ fontFamily: fonts.bold, fontSize: 10, color: colors.text }}>
              {ch.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
