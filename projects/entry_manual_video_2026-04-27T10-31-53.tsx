
import { registerRoot } from "remotion";
import { Composition } from "remotion";
import GeneratedComponent from "./manual_video_2026-04-27T10-31-53";

export const RemotionRoot = () => {
  return (
    <Composition
      id={"north-america"}
      component={GeneratedComponent}
      durationInFrames={150}
      fps={30}
      width={1280}
      height={18}
    />
  );
};

registerRoot(RemotionRoot);
