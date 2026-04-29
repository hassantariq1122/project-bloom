import TrackFlowApp from "@/trackflow/TrackFlowApp";
import { TrackProvider } from "@/trackflow/store";

const Index = () => (
  <TrackProvider>
    <TrackFlowApp />
  </TrackProvider>
);

export default Index;
