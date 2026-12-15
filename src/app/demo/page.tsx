import { Brand } from "@/components/shell";
import { SampleWorkspace } from "./workspace";
import "./sample.css";

export const metadata = { title: "Sample workspace" };

export default function Demo() {
  return <SampleWorkspace brand={<Brand />} />;
}
