
import { registerRoot } from "remotion";
import { Composition } from "remotion";
import GeneratedComponent from "./manual_video_2026-04-27T09-11-12";

export const RemotionRoot = () => {
  return (
    <Composition
      id={"GlobalRouteJourney001"}
      component={GeneratedComponent}
      durationInFrames={270}
      fps={30}
      width={1920}
      height={1080}
    />
  );
};

registerRoot(RemotionRoot);
