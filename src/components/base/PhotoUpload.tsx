import { useEffect, useState } from "react"
import { useMutation } from "@tanstack/react-query"
import { UserI, useUserStore } from "../../store/auth"
import { avatarColor, initialsOf, isRealPhoto } from "./Avatar"
import { CameraIcon } from "@heroicons/react/24/solid"
import { compressImage, uploadToCloudinary } from "../../hooks/posts"

export interface Props {
    value: string
    setValue: (v: string) => void
    readOnly?: boolean
    /** used for the initials fallback; defaults to the signed-in user's name */
    name?: string
}

interface UploadAvatarInput {
    image: File
    onProgress?: (progress: number) => void
}

const PhotoUpload = ({ value, setValue, readOnly, name }: Props) => {
    const { user } = useUserStore()
    const displayName = name ?? (user as UserI)?.name
    const [file, setFile] = useState<File>()
    const [previewUrl, setPreviewUrl] = useState<string>("")
    const [uploadProgress, setUploadProgress] = useState<number>(0)

    const { mutate, isPending } = useMutation({
        mutationFn: async (input: UploadAvatarInput): Promise<string> => {
            const compressedBlob = await compressImage(input.image, {
                maxWidthOrHeight: 200,
                quality: 0.8,
                maxSizeMB: 0.1,
            })

            const avatarUrl = await uploadToCloudinary(
                compressedBlob,
                "avatars",
                `avatar-${Date.now()}`,
                input.onProgress
            )

            return avatarUrl
        },
    })

    useEffect(() => {
        if (!file) return

        const localUrl = URL.createObjectURL(file)
        setPreviewUrl(localUrl)

        mutate(
            {
                image: file,
                onProgress: (pct) => setUploadProgress(pct),
            },
            {
                onSuccess: (remoteUrl) => {
                    setValue(remoteUrl)
                },
                onError: (error) => {
                    console.error("Avatar upload failed:", error)
                },
            }
        )

        return () => URL.revokeObjectURL(localUrl)
    }, [file, mutate, setValue])

    // a real photo (just picked or saved); otherwise the initials fallback used across the app
    const imageSrc = previewUrl || (isRealPhoto(value) ? value : "")

    return (
        <div className="relative h-30 w-30">
            {/* the round picture */}
            <div data-avatar className="absolute inset-0 overflow-hidden rounded-full">
                {imageSrc ? (
                    <img
                        src={imageSrc}
                        className={`h-full w-full object-cover transition-opacity duration-200 ${isPending ? "opacity-40" : "opacity-100"}`}
                        alt="Profile preview"
                    />
                ) : (
                    // no photo yet: initials on the person's colour (same as every Avatar)
                    <span
                        className="flex h-full w-full items-center justify-center text-4xl font-semibold tracking-wide text-white"
                        style={{ backgroundColor: avatarColor(displayName) }}
                    >
                        {initialsOf(displayName)}
                    </span>
                )}

                {/* uploading: progress over the picture; with a photo: camera to change it */}
                {(isPending || (imageSrc && !readOnly)) && (
                    <div className={`absolute inset-0 flex flex-col items-center justify-center text-white ${isPending ? "bg-black/60" : "bg-black/40"}`}>
                        {isPending ? (
                            <div className="pointer-events-none flex flex-col items-center justify-center">
                                <div className="mb-1 h-6 w-6 animate-spin rounded-full border-2 border-white border-t-transparent" />
                                <span className="font-mono text-[10px] font-semibold">{uploadProgress}%</span>
                            </div>
                        ) : (
                            <CameraIcon className="pointer-events-none h-10 w-10" />
                        )}
                    </div>
                )}
            </div>

            {/* no photo yet: keep the initials clear, show a small camera badge instead */}
            {!imageSrc && !isPending && !readOnly && (
                <span data-round className="pointer-events-none absolute bottom-0.5 right-0.5 flex h-9 w-9 items-center justify-center rounded-full border-2 border-paper bg-primary text-white">
                    <CameraIcon className="h-4 w-4" />
                </span>
            )}

            {/* Invisible native input layered over the top */}
            <input
                type="file"
                accept="image/*"
                aria-label={imageSrc ? "Change profile photo" : "Add a profile photo"}
                disabled={isPending || readOnly}
                className="absolute inset-0 z-10 h-full w-full cursor-pointer rounded-full opacity-0 disabled:cursor-not-allowed"
                onChange={(e) => {
                    const selectedFile = e.currentTarget?.files?.[0]
                    if (selectedFile) setFile(selectedFile)
                }}
            />
        </div>
    )
}

export default PhotoUpload
