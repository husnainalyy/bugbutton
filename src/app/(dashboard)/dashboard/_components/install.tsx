import { scriptTag, tellYourBuilder } from "@/lib/dashboard/install";
import { CopyBlock } from "./client";

export function InstallSteps({ publicKey }: { publicKey: string }) {
  return (
    <div className="grid gap-7 lg:grid-cols-2">
      <CopyBlock
        title="Lovable, Cursor, Bolt or v0: paste this in the chat"
        text={tellYourBuilder(publicKey)}
        label="Copy the message"
      />
      <CopyBlock title="Or add the line yourself, before </body>" text={scriptTag(publicKey)} label="Copy the line" />
    </div>
  );
}
