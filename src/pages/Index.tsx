import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import TrackFlowApp from "@/trackflow/TrackFlowApp";
import { TrackProvider, useTrack } from "@/trackflow/store";

function Inner() {
  const { loading, session } = useTrack();
  const navigate = useNavigate();
  useEffect(() => {
    if (!loading && !session) navigate("/auth", { replace: true });
  }, [loading, session, navigate]);
  if (loading) return <div className="min-h-screen flex items-center justify-center text-sm text-muted-foreground">Loading…</div>;
  if (!session) return null;
  return <TrackFlowApp />;
}

const Index = () => (
  <TrackProvider>
    <Inner />
  </TrackProvider>
);

export default Index;
