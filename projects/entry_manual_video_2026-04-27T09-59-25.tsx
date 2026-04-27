
import { registerRoot } from "remotion";
import { Composition } from "remotion";
import GeneratedComponent from "./manual_video_2026-04-27T09-59-25";

export const RemotionRoot = () => {
  return (
    <Composition
      id={"GeneratedVideo"}
      component={GeneratedComponent}
      durationInFrames={150}
      fps={30}
      width={1920}
      height={1080}
    />
  );
};

registerRoot(RemotionRoot);
