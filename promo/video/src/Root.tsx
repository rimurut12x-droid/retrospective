import { Composition } from "remotion";
import { Retro, DURATION, FPS } from "./Retro";

export const RemotionRoot: React.FC = () => {
  return <Composition id="Retrospective" component={Retro} durationInFrames={DURATION} fps={FPS} width={1920} height={1080} />;
};
