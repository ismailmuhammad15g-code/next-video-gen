
import { registerRoot } from "remotion";
import { Composition } from "remotion";
import GeneratedComponent from "./manual_video_2026-04-27T10-20-36";

export const RemotionRoot = () => {
  return (
    <Composition
      id={"GeneratedVideo"}
      component={GeneratedComponent}
      durationInFrames={150}
      fps={30}
      width={600}
      height={400}
    />
  );
};

registerRoot(RemotionRoot);
