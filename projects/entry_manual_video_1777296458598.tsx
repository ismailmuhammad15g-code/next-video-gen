
import { registerRoot } from "remotion";
import { Composition } from "remotion";
import GeneratedComponent from "./manual_video_1777296458598";

export const RemotionRoot = () => {
  return (
    <Composition
      id={"Earth3D-Animation"}
      component={GeneratedComponent}
      durationInFrames={150}
      fps={30}
      width={4096}
      height={2048}
    />
  );
};

registerRoot(RemotionRoot);
