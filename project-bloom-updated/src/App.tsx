import { Toaster } from "sonner";
import { TrackProvider } from "./trackflow/store";
import TrackFlowApp from "./trackflow/TrackFlowApp";

export default function App() {
  return (
    <TrackProvider>
      <TrackFlowApp />
      <Toaster richColors position="top-right" />
    </TrackProvider>
  );
}
