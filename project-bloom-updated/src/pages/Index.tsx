import TrackFlowApp from "@/trackflow/TrackFlowApp";
import { TrackProvider, useTrack } from "@/trackflow/store";

function Inner() {
  const { loading } = useTrack();
  if (loading) return <div className="min-h-screen flex items-center justify-center text-sm text-muted-foreground">Loading…</div>;
  return <TrackFlowApp />;
}

const Index = () => (
  <TrackProvider>
    <Inner />
  </TrackProvider>
);

export default Index;
