"use client"
import React, { use, useEffect, useState } from "react";
import FormInput from "../_components/Forminput";
import PreviewResult from "../_components/PreviewResult";
import axios from "axios";
import { useAuthContext } from "@/app/provider";
import { useRouter } from "next/dist/client/components/navigation";

type FormData={
    file?:File|undefined,
    description:string,
    size:string,
    imageUrl?:string,
    avatar?:string
}

function ProductImages({title, enableAvatar}:any){
    
    const [formData,setFormData] = useState<FormData>();
    const [loading,setLoading] = useState(false);
    const {user}=useAuthContext();
    const router = useRouter();
    useEffect(() => {
        if (!user) {
          router.push('/login');
        }
      }, [user,]);


    const onHandleInputChange=(field:string,value:string)=>{
        setFormData((prev:any) =>(
            {
                ...prev,
                [field]:value
            }
        ))
    }

    const OnGenerate=async()=>{
        if(!formData?.file && formData?.imageUrl){
            alert('Please upload Product Image');
            return;
        }
        // if(formData?.description || formData?.size){
        //     alert('Enter all fields');
        //     return;
        // }
        setLoading(true);
        const formData_ = new FormData();
        //@ts-ignore
        formData_.append('file',formData?.file);
        formData_.append('description',formData?.description??'')
        formData_?.append('size',formData?.size??'1028x1028');
        formData_?.append('userEmail',user?.email?? '');
        formData_?.append('avatar',formData?.avatar??'');

        //Make API Call
        const result = await axios.post('/api/generate-product-image',formData_)
        console.log(result.data);

        //Final Result
        setLoading(false);

    }


    return(
        <div>
            <h2 className="font-bold text-2xl mb-3">{title?title:'AI Product Image Generator'}</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                <div>
                    <FormInput onHandleInputChange={(field:string,value:string)=>onHandleInputChange(field,value)}
                        OnGenerate={OnGenerate}
                        loading={loading}
                        enableAvatar={enableAvatar}
                        />
                </div>
                <div className="md:col-span-2">
                    <PreviewResult/>
                </div>
            </div>
        </div>
    )
}

export default ProductImages