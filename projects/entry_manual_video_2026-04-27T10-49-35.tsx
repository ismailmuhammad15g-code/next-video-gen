
import { registerRoot } from "remotion";
import { Composition } from "remotion";
import GeneratedComponent from "./manual_video_2026-04-27T10-49-35";

export const RemotionRoot = () => {
  return (
    <Composition
      id={"ocean"}
      component={GeneratedComponent}
      durationInFrames={150}
      fps={30}
      width={24}
      height={24}
    />
  );
};

registerRoot(RemotionRoot);
