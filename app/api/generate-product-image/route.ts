import { imagekit } from "@/lib/imagekit";
import { clientOpenAi } from "@/lib/openai";
import { updateDoc, collection, query, where, getDocs, setDoc, doc } from "firebase/firestore";
import { db } from "@/configs/firebaseConfig";
import { NextRequest, NextResponse } from "next/server";

const PROMPT =`Create a vibrant product showcase image featuring uploaded image in the center,surrounded by dynamic splashes of liquid or relevant
materil Use a clean,colorfull backgroung to make the product stand out.Include subtle elements related to the product's flavor, ingredients,or theme floating around to add context and visual interset.
Ensure the product is sharp and in focus,with motion and energy conveyed through the splash effects, Also give me image to video prompt for same in JSON format:{textToImage:'',imageToVideo:''}`

const AVATAR_PROMPT=`Create a vibrant product showcase image featuring the
uploaded product image being held naturally by the uploaded avatar
image. Position the product clearly in the avataris hands,
making it the focal point of the scene. Surround the product
with dynamic splashes of liquid or relevant materials that complement
the product. Use a clean, colorful background to make the product stand out.
Add subtle floating elements related to the productis flavor, ingredients,
or theme for extra context and visual interest. Ensure both the avatar and
! product are sharp, well-lit, and in focus, while motion and energy are conveyed
through the splash effects.Also give me image to video prompt for same
lin JSON format: {textToImage:'', imageToVideo:''}`


export async function POST(req:NextRequest) {
    const formData= await req.formData();
    const file = formData.get('file') as File;
    const description=formData.get('description');
    const size=formData?.get('size');
    const userEmail=formData?.get('userEmail');
    const avatar=formData?.get('avatar') as string;

    const userRef=collection(db,'users');
    const q=query(userRef,where('userEmail','==',userEmail));
    const querySnapshot=await getDocs(q);
    const userDoc=querySnapshot.docs[0];
    const userInfo=userDoc.data();

        //Save to Database
        const docId= Date.now().toString();
        //@ts-ignore
    await setDoc(doc(db, 'users',docId),{
        userEmail:userEmail,
        status:'pending',
        description: description,
        size: size
    })
    
    


    //Upload Product Image
    const arrayBuffer = await file.arrayBuffer();
    const base64File=Buffer.from(arrayBuffer).toString('base64')

    const imagekitRef = await imagekit.upload({
        file:base64File,
        fileName:Date.now()+".png",
            isPublished:true
    });
    console.log(imagekitRef.url);

 


    //Generate Product Image Prompt using ChatGPT

    const response = await clientOpenAi.responses.create({
        model: "gpt-4.1-mini",
        input: [
            //@ts-ignore
            {
                role:'user',    
                content:[
                    {
                        type:'input_text',
                        text: avatar?.length>2 ? AVATAR_PROMPT : PROMPT
                    },
                    //@ts-ignore
                    {
                        type:'input_image',
                        image_url:imagekitRef.url
                    }
                ]
            }
        ]
    });
    const textOutput=response.output_text?.trim();
    let json;
    try {
        json = JSON.parse(textOutput || '{}');
    } catch (error) {
        console.error('Error parsing JSON:', error);
        return NextResponse.json({ error: 'Failed to parse AI response' }, { status: 500 });
    }

    //Generate Image Product
    // Ensure size is a valid string literal or undefined
    let validSize: "auto" | "1024x1024" | "1024x1536" | "1536x1024" | undefined = undefined;
    if (size === "auto" || size === "1024x1024" || size === "1024x1536" || size === "1536x1024") {
        validSize = size as unknown as typeof validSize;
    } else {
        validSize = "auto";
    }

    const ImageResponse=await clientOpenAi.responses.create({
        model:'gpt-4.1-mini',
        max_output_tokens:500,
        input:[
            {
                role:'user',
                content: [
                    { type: "input_text", text: json?.textToImage },
                    { type: "input_image", image_url: String(imagekitRef.url), detail: "auto" as "auto" },
                    ...(avatar ?.length>2 ? [{ type: "input_image" as const, image_url: String(avatar), detail: "auto" as "auto" }] : [])
                ]
            }
        ],
        tools:[{type:'image_generation', quality:'low', size: validSize}]
    })
    console.log(ImageResponse.output);
    const imageData=ImageResponse.output?.
    filter((item:any)=>item.type==='image_generation_call')
    .map((item:any)=>item.result);

    const generatedImage=imageData[0];//base64 Image

    //Upload generate Image to Imagekit
    const uploadResult=await imagekit.upload({
        file:`data:image/png:base64,${generatedImage}`,
        fileName:`generate-${Date.now()}.png`,
        isPublished:true
    })

    //Update Doc
    //@ts-ignore
    await updateDoc(doc(db,'users',docId),{
    finalProductImageUrl: typeof uploadResult?.url === 'string' ? uploadResult.url : '',
    productImageUrl: typeof imagekitRef.url === 'string' ? imagekitRef.url : '',
    status:'completed',
    userInfo:userInfo?.credits-5,
    imageToVideoPrompt:json?.imageToVideo // Save Image to Video Prompt
    })

    


    return NextResponse.json(uploadResult?.url);

}


