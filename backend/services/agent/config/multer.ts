import fs from "fs"
import multer from "multer"
import path from "path"
import type { Request } from "express";

const uploadDir = path.resolve("./temp")
if(!fs.existsSync(uploadDir)){
    fs.mkdirSync(uploadDir, {recursive: true})
}


const storage = multer.diskStorage({
    destination(req: Request, file: Express.Multer.File, cb: (error: Error | null, destination: string) => void){
       cb(null, uploadDir)
    },
    filename(req: Request, file: Express.Multer.File, cb: (error: Error | null, filename: string) => void){
        cb(null, `${Date.now()}-${file.originalname}`)
    }
})

const fileFilter:multer.Options["fileFilter"] = (req, file, cb) => {
    if(file.mimetype == "application/pdf" || file.mimetype.startsWith("image/")){
        cb(null, true)
    }else{
        cb(new Error("Only PDF and Images are allowed."))
    }
}

export default multer({
    storage, fileFilter, limits: {
        fileSize: 20 * 1024 * 1024
    }
})