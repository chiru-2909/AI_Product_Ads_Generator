import { db } from "@/configs/firebaseConfig";
import { imagekit } from "@/lib/imagekit";
import { replicate } from "@/lib/replicate";
import { updateDoc, doc } from "firebase/firestore";
import { NextRequest, NextResponse } from "next/server";

export async function POST(req:NextRequest){
    const {imageUrl, imageToVideoPrompt, uid, docId } = await req.json();

    const input = {
        image: imageUrl,
        prompt: imageToVideoPrompt
    };

    await updateDoc(doc(db,'users',docId),{
        imageToVideoStatus:'pending'
    })

    type ReplicateOutput = string | { url: string };
    const rawOutput = await replicate.run("wan-video/wan-2.5-t2v-fast", { input });
    let output: ReplicateOutput;
    if (typeof rawOutput === "string") {
        output = rawOutput;
    } else if (rawOutput && typeof rawOutput === "object" && "url" in rawOutput && typeof rawOutput.url === "string") {
        output = { url: rawOutput.url };
    } else {
        throw new Error("Unexpected output format from replicate.run");
    }

    //@ts-ignore
    console.log(output.url ?? output);

    
    await updateDoc(doc(db,'users',docId),{
        imageToVideoStatus:'completed'
    })

    //Save to Imagekit
    const videoUrl = typeof output === "string" ? output : output.url;
    const resp = await fetch(videoUrl);
    const videoBuffer = Buffer.from(await resp.arrayBuffer());

    const uploadResult=await imagekit.upload({
        file:videoBuffer,
        fileName:'video_${Date.now()}.mp4',
        isPublished:true
    })

    await updateDoc(doc(db,'users',docId),{
        imageToVideoStatus:'completed',
        videoUrl:uploadResult.url
    })

    //Update User Credits

    
    //@ts-ignore
    return NextResponse.json(videoUrl);
}