import { Sparkle } from "@phosphor-icons/react/dist/ssr/Sparkle";
import { requireCompleteProfile } from "../../lib/auth";
import AppShell from "../components/app-shell";
import StudioUpload from "../components/studio-upload";
export default async function Create() {
 await requireCompleteProfile();
 return <AppShell signedIn current="create"><main className="studio-page"><header className="section-heading"><div><p className="overline"><Sparkle size={13}/> THE AI MEME STUDIO</p><h1>Turn your photo<br/><span>into a meme.</span></h1><div className="studio-intro"><span><b>1</b>Upload a photo</span><span><b>2</b>Pick a caption</span><span><b>3</b>Publish your meme</span></div></div></header><StudioUpload/></main></AppShell>;
}
