// // hooks/usePosts.ts
// import {
//   useQuery,
//   keepPreviousData,
//   useInfiniteQuery,
// } from "@tanstack/react-query";
// import { PostI } from "../components/pages/tabs/Post";
// // import commercialIcon from "../../../assets/upload/commercial.png";
// // import residentialIcon from "../../../assets/upload/residential.png";
// // import hostelIcon from "../../../assets/upload/hostel.png";

// // types/api.ts

// interface PaginationControls {
//   Limit: number;
//   Page: number;
//   Total: number;
// }

// interface APIRequest {
//   pagination: {
//     limit: number;
//     page: number;
//   };
//   search?: string;
//   columns?: Array<{
//     column: string;
//     operator: string;
//     value: unknown;
//     label?: string;
//   }>;
// }

// export interface PaginatedResponse<T> {
//   content: T[];
//   total?: number;
//   page?: number;
//   limit?: number;
//   totalPages?: number;
// }

// interface UsePostsParams {
//   page?: number;
//   limit?: number;
//   enabled?: boolean;
// }

// export const usePosts = ({
//   page = 1,
//   limit = 10,
//   enabled = true,
// }: UsePostsParams) => {
//   return useQuery({
//     queryKey: ["posts", "feed", page, limit],
//     queryFn: async () =>
//       await Post<APIRequest, PostI[]>("posts/feed", {
//         pagination: { limit, page },
//       }),
//     placeholderData: keepPreviousData,
//     enabled,
//   });
// };
// // hooks/useAddPost.ts
// import { useMutation, useQueryClient } from "@tanstack/react-query";
// import imageCompression from "browser-image-compression";
// import { Get, Post } from "../../api";
// import { useParams } from "react-router";
// import { useAppStore } from "../store/app";
// import {
//   UploadWorkerDoneMsg,
//   UploadWorkerErrorMsg,
//   UploadWorkerProgressMsg,
//   UploadWorkerRequest,
// } from "./imageUpload.worker";

// /* ---------------------------------------------------------------------- */
// /* Env                                                                     */
// /* ---------------------------------------------------------------------- */

// const CLOUDINARY_CLOUD_NAME = import.meta.env
//   .VITE_CLOUDINARY_CLOUD_NAME as string;
// const CLOUDINARY_UPLOAD_PRESET = import.meta.env
//   .VITE_CLOUDINARY_UPLOAD_PRESET as string;
// const CLOUDINARY_UPLOAD_URL = `https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD_NAME}/image/upload`;

// /* ---------------------------------------------------------------------- */
// /* Types                                                                   */
// /* ---------------------------------------------------------------------- */

// export type PostAssetType = "image" | "thumb";

// export interface PostAsset {
//   URL: string;
//   Type: PostAssetType;
// }

// export interface PriceInput {
//   Amount: number;
//   Currency: string;
// }

// export interface LocationInput {
//   Name: string;
//   Coordinates: { Lat: number; Lon: number };
// }

// export interface AddPostInput {
//   type: string;
//   bathrooms: number;
//   bedrooms: number;
//   toilets: number;
//   negotiable: boolean;
//   months: number;
//   units: number;
//   price: PriceInput;
//   location: LocationInput;
//   amenities: string[];
//   extras: string[];
//   images: File[];
//   onProgress?: (percentPerImage: Record<number, number>) => void;
// }

// // interface PostPayload {
// //   Type: string;
// //   Bathrooms: number;
// //   Bedrooms: number;
// //   Toilets: number;
// //   Negotiable: boolean;
// //   Months: number;
// //   Units: number;
// //   Assets: PostAsset[];
// //   Price: PriceInput;
// //   Location: LocationInput;
// //   Amenities: string[];
// //   Extras: string[];
// // }

// /* ---------------------------------------------------------------------- */
// /* Compression: jSquash (WASM, fast desktop/modern-phone path) with a       */
// /* browser-image-compression fallback (pure JS/canvas worker, works on      */
// /* low-end/older phones or when WASM fails to init).                       */
// /* ---------------------------------------------------------------------- */

// interface CompressTarget {
//   maxWidthOrHeight: number;
//   quality: number; // 0-1
//   maxSizeMB?: number; // used to drive the 1KB thumb target
// }

// async function compressWithJSquash(
//   file: File,
//   target: CompressTarget
// ): Promise<Blob> {
//   // Loaded dynamically so a failed WASM init on an old/low-memory device
//   // doesn't break the bundle — we just fall through to the JS fallback.
//   const [
//     { decode: decodeJpeg },
//     { decode: decodePng },
//     { encode: encodeWebp },
//     { default: resizeMod },
//   ] = await Promise.all([
//     import("@jsquash/jpeg"),
//     import("@jsquash/png"),
//     import("@jsquash/webp"),
//     import("@jsquash/resize"),
//   ]);

//   const buffer = await file.arrayBuffer();
//   let imageData;
//   if (file.type === "image/png") {
//     imageData = await decodePng(buffer);
//   } else {
//     imageData = await decodeJpeg(buffer);
//   }

//   const scale = Math.min(
//     1,
//     target.maxWidthOrHeight / Math.max(imageData.width, imageData.height)
//   );
//   const resized =
//     scale < 1
//       ? await resizeMod(imageData, {
//           width: Math.round(imageData.width * scale),
//           height: Math.round(imageData.height * scale),
//         })
//       : imageData;

//   const webpBuffer = await encodeWebp(resized, {
//     quality: Math.round(target.quality * 100),
//   });
//   return new Blob([webpBuffer], { type: "image/webp" });
// }

// async function compressWithFallback(
//   file: File,
//   target: CompressTarget
// ): Promise<Blob> {
//   return imageCompression(file, {
//     maxWidthOrHeight: target.maxWidthOrHeight,
//     maxSizeMB: target.maxSizeMB ?? 1,
//     useWebWorker: true,
//     fileType: "image/webp",
//     initialQuality: target.quality,
//   });
// }

// /**
//  * Three-tier compression:
//  *  1. jSquash (WASM MozJPEG/WebP codecs) — best ratio, needs WASM support.
//  *  2. browser-image-compression (canvas + worker) — works on virtually every
//  *     phone, including older Android WebViews where WASM is flaky/slow.
//  *  3. Original file, untouched — last resort so the post can still be created.
//  */
// export async function compressImage(
//   file: File,
//   target: CompressTarget
// ): Promise<Blob> {
//   try {
//     return await compressWithJSquash(file, target);
//   } catch {
//     try {
//       return await compressWithFallback(file, target);
//     } catch {
//       return file;
//     }
//   }
// }

// /* ---------------------------------------------------------------------- */
// /* Cloudinary client-side upload (unsigned preset, no backend round trip)  */
// /* ---------------------------------------------------------------------- */

// export function uploadToCloudinary(
//   blob: Blob,
//   folder: string,
//   filename: string,
//   onProgress?: (pct: number) => void
// ): Promise<string> {
//   return new Promise<string>((resolve, reject) => {
//     const formData = new FormData();
//     formData.append("file", blob, filename);
//     formData.append("upload_preset", CLOUDINARY_UPLOAD_PRESET);
//     formData.append("folder", folder);

//     const xhr = new XMLHttpRequest();

//     xhr.upload.addEventListener("progress", (e) => {
//       if (e.lengthComputable && onProgress) {
//         onProgress(Math.min(Math.round((e.loaded / e.total) * 100), 99));
//       }
//     });

//     xhr.addEventListener("load", () => {
//       try {
//         const data = JSON.parse(xhr.responseText);
//         if (xhr.status >= 200 && xhr.status < 300 && data?.secure_url) {
//           onProgress?.(100);
//           resolve(data.secure_url as string);
//         } else {
//           reject(new Error(data?.error?.message || "Cloudinary upload failed"));
//         }
//       } catch {
//         reject(new Error("Cloudinary upload failed: invalid response"));
//       }
//     });

//     xhr.addEventListener("error", () =>
//       reject(new Error("Cloudinary upload failed: network error"))
//     );
//     xhr.addEventListener("abort", () =>
//       reject(new Error("Cloudinary upload was cancelled"))
//     );

//     xhr.open("POST", CLOUDINARY_UPLOAD_URL);
//     xhr.send(formData);
//   });
// }

// /* ---------------------------------------------------------------------- */
// /* Hook                                                                    */
// /* ---------------------------------------------------------------------- */

// let worker: Worker | null = null;
// function getWorker(): Worker {
//   if (!worker) {
//     worker = new Worker(new URL("./imageUpload.worker.ts", import.meta.url), {
//       type: "module",
//     });
//   }
//   return worker;
// }

// export function useUploadImages() {
//   return useMutation({
//     mutationFn: (input: UploadImagesInput): Promise<PostAsset[]> => {
//       return new Promise((resolve, reject) => {
//         const w = getWorker();
//         const jobId = crypto.randomUUID();
//         const progressMap: Record<number, number> = {};

//         const handleMessage = (
//           e: MessageEvent<
//             UploadWorkerProgressMsg | UploadWorkerDoneMsg | UploadWorkerErrorMsg
//           >
//         ) => {
//           const msg = e.data;
//           if (msg.jobId !== jobId) return;

//           if (msg.type === "progress") {
//             progressMap[msg.index] = msg.pct;
//             input.onProgress?.({ ...progressMap });
//           } else if (msg.type === "done") {
//             w.removeEventListener("message", handleMessage);
//             resolve(msg.assets as PostAsset[]);
//           } else if (msg.type === "error") {
//             w.removeEventListener("message", handleMessage);
//             reject(new Error(msg.error));
//           }
//         };

//         w.addEventListener("message", handleMessage);

//         const req: UploadWorkerRequest = {
//           type: "upload",
//           jobId,
//           images: input.images.map((file, index) => ({ file, index })),
//           cloudName: CLOUDINARY_CLOUD_NAME,
//           uploadPreset: CLOUDINARY_UPLOAD_PRESET,
//         };
//         w.postMessage(req);
//       });
//     },
//   });
// }

// // hooks/posts.ts
// // NOTE: adjust these two import paths to match your project structure —
// // `Post` is your existing generic HTTP helper, `compressImage` /
// // `uploadToCloudinary` are your existing image utilities. Nothing in
// // those files needs to change.

// export interface PostAsset {
//   URL: string;
//   Type: "image" | "thumb";
// }

// export interface UploadImagesInput {
//   images: File[];
//   onProgress?: (progress: Record<number, number>) => void;
// }

// export interface AddPostInput {
//   type: string;
//   bathrooms: number;
//   bedrooms: number;
//   toilets: number;
//   negotiable: boolean;
//   months: number;
//   units: number;
//   price: { Amount: number; Currency: string };
//   location: { Name: string; Coordinates: { Lat: number; Lon: number } };
//   amenities: string[];
//   extras: string[];
//   assets: PostAsset[]; // already-uploaded assets — this hook never uploads
// }

// /* ------------------------------------------------------------------ */
// /* Step 1: upload + compress images ONLY. Never touches /posts.        */
// /* Safe to call the moment the user finishes picking photos, since it  */
// /* creates nothing in the database — just returns asset URLs.          */
// // /* ------------------------------------------------------------------ */
// // export function useUploadImages() {
// //   return useMutation({
// //     mutationFn: async (input: UploadImagesInput): Promise<PostAsset[]> => {
// //       const progressMap: Record<number, number> = {};
// //       const assets: PostAsset[] = [];

// //       for (let i = 0; i < input.images.length; i++) {
// //         const file = input.images[i];

// //         const [normalBlob, thumbBlob] = await Promise.all([
// //           compressImage(file, { maxWidthOrHeight: 1600, quality: 0.8 }),
// //           compressImage(file, {
// //             maxWidthOrHeight: 100,
// //             quality: 0.4,
// //             maxSizeMB: 0.001,
// //           }),
// //         ]);

// //         const [normalUrl, thumbUrl] = await Promise.all([
// //           uploadToCloudinary(
// //             normalBlob,
// //             "posts",
// //             `post-${Date.now()}-${i}`,
// //             (pct) => {
// //               progressMap[i] = pct;
// //               input.onProgress?.({ ...progressMap });
// //             }
// //           ),
// //           uploadToCloudinary(
// //             thumbBlob,
// //             "posts/thumbs",
// //             `post-thumb-${Date.now()}-${i}`
// //           ),
// //         ]);

// //         assets.push({ URL: normalUrl, Type: "image" });
// //         assets.push({ URL: thumbUrl, Type: "thumb" });
// //       }

// //       return assets;
// //     },
// //   });
// // }

// // /* ------------------------------------------------------------------ */
// // /* Step 2: create the actual post. Called exactly once, on final       */
// // /* submit, using assets that were already uploaded in step 1.          */
// // /* ------------------------------------------------------------------ */
// // export function useCreatePost() {
// //   const queryClient = useQueryClient();

// //   return useMutation({
// //     mutationFn: async (input: AddPostInput) => {
// //       const payload: PostPayload = {
// //         Type: input.type,
// //         Bathrooms: input.bathrooms,
// //         Bedrooms: input.bedrooms,
// //         Toilets: input.toilets,
// //         Negotiable: input.negotiable,
// //         Months: input.months,
// //         Units: input.units,
// //         Assets: input.assets,
// //         Price: input.price,
// //         Location: input.location,
// //         Amenities: input.amenities,
// //         Extras: input.extras,
// //       };

// //       return Post("/posts", payload);
// //     },
// //     onSuccess: () => {
// //       queryClient.invalidateQueries({ queryKey: ["posts"] });
// //     },
// //   });
// // }

// /* ------------------------------------------------------------------ */
// /* Types                                                                */
// /* ------------------------------------------------------------------ */

// export interface PostAsset {
//   URL: string;
//   Type: "image" | "thumb";
// }

// export interface UploadImagesInput {
//   images: File[];
//   onProgress?: (progress: Record<number, number>) => void;
// }

// export interface AddPostInput {
//   type: string;
//   bathrooms: number;
//   bedrooms: number;
//   toilets: number;
//   negotiable: boolean;
//   months: number;
//   units: number;
//   price: { Amount: number; Currency: string };
//   location: { Name: string; Coordinates: { Lat: number; Lon: number } };
//   amenities: string[];
//   extras: string[];
//   assets: PostAsset[]; // already-uploaded assets — this hook never uploads
// }

// // interface PostPayload {
// //   Type: string;
// //   Bathrooms: number;
// //   Bedrooms: number;
// //   Toilets: number;
// //   Negotiable: boolean;
// //   Months: number;
// //   Units: number;
// //   Assets: PostAsset[];
// //   Price: { Amount: number; Currency: string };
// //   Location: { Name: string; Coordinates: { Lat: number; Lon: number } };
// //   Amenities: string[];
// //   Extras: string[];
// // }

// /* ------------------------------------------------------------------ */
// /* Step 1: upload + compress images ONLY. Never touches /posts.        */
// /* Safe to call the moment the user finishes picking photos, since it  */
// /* creates nothing in the database — just returns asset URLs.          */
// /* ------------------------------------------------------------------ */
// // export function useUploadImages() {
// //   return useMutation({
// //     mutationFn: async (input: UploadImagesInput): Promise<PostAsset[]> => {
// //       const progressMap: Record<number, number> = {};
// //       const assets: PostAsset[] = [];

// //       for (let i = 0; i < input.images.length; i++) {
// //         const file = input.images[i];

// //         const [normalBlob, thumbBlob] = await Promise.all([
// //           compressImage(file, { maxWidthOrHeight: 1600, quality: 0.8 }),
// //           compressImage(file, {
// //             maxWidthOrHeight: 100,
// //             quality: 0.4,
// //             maxSizeMB: 0.001,
// //           }),
// //         ]);

// //         const [normalUrl, thumbUrl] = await Promise.all([
// //           uploadToCloudinary(
// //             normalBlob,
// //             "posts",
// //             `post-${Date.now()}-${i}`,
// //             (pct) => {
// //               progressMap[i] = pct;
// //               input.onProgress?.({ ...progressMap });
// //             }
// //           ),
// //           uploadToCloudinary(
// //             thumbBlob,
// //             "posts/thumbs",
// //             `post-thumb-${Date.now()}-${i}`
// //           ),
// //         ]);

// //         assets.push({ URL: normalUrl, Type: "image" });
// //         assets.push({ URL: thumbUrl, Type: "thumb" });
// //       }

// //       return assets;
// //     },
// //   });
// // }

// /* ------------------------------------------------------------------ */
// /* Step 2: create the actual post. Called exactly once, on final       */
// /* submit, using assets that were already uploaded in step 1.          */
// /* ------------------------------------------------------------------ */
// export function useCreatePost() {
//   const queryClient = useQueryClient();

//   return useMutation({
//     mutationFn: async (input: PostI) => {
//       const payload = input;
//       return await Post<PostI, unknown>("/posts", payload);
//     },
//     onSuccess: () => {
//       queryClient.invalidateQueries({ queryKey: ["posts"] });
//     },
//   });
// }

// // hooks/posts.ts

// interface UseInfinitePostsParams {
//   limit: number;
//   search?: string;
// }
// export const useInfinitePosts = ({ limit, search }: UseInfinitePostsParams) => {
//   const { filters = [] } = useAppStore();
//   const trimmedSearch = search?.trim() || "";

//   return useInfiniteQuery({
//     queryKey: ["posts", "infinite", limit, filters.length, trimmedSearch],
//     queryFn: async ({ pageParam }) => {
//       const res = await Post<APIRequest, PostI[]>("posts/feed", {
//         pagination: {
//           limit,
//           page: pageParam,
//         },
//         ...(filters.length > 0 ? { columns: filters } : {}),
//         ...(trimmedSearch ? { search: trimmedSearch } : {}),
//       });

//       return {
//         data: res?.data || [],
//         pagination: res?.pagination as unknown as PaginationControls,
//       };
//     },
//     initialPageParam: 1,
//     getNextPageParam: (lastPage) => {
//       // 1. If the previous page request threw an error or returned nothing,
//       // halt right here and don't try to read any properties.
//       if (!lastPage || !lastPage.pagination) {
//         return undefined;
//       }

//       // 2. Safely read pagination with fallback values to prevent NaN crashes
//       const Page = lastPage.pagination.Page;
//       const Limit = lastPage.pagination.Limit;
//       const Total = lastPage.pagination.Total;

//       if (Page === undefined || Limit === undefined || Total === undefined) {
//         return undefined;
//       }

//       const fetchedSoFar = Page * Limit;
//       return fetchedSoFar < Total ? Page + 1 : undefined;
//     },
//   });
// };

// export const useGeoData = () => {
//   return useQuery({
//     queryKey: ["geo"],
//     queryFn: async () => await Get<Partial<PostI>[]>("posts/feed/geo"),
//   });
// };

// export const usePostDetails = () => {
//   const { postId } = useParams();
//   return useQuery({
//     queryKey: ["details"],
//     queryFn: async () => await Get<PostI>("posts/post/" + postId),
//   });
// };

// hooks/posts.ts
import {
  useQuery,
  useMutation,
  useQueryClient,
  useInfiniteQuery,
  keepPreviousData,
} from "@tanstack/react-query";
import { useEffect, useMemo } from "react";
import { useParams } from "react-router";
import imageCompression from "browser-image-compression";
import { Post } from "../../api";
import { PostI } from "../components/pages/tabs/Post";
import { useAppStore } from "../store/app";
import { feedFactory, type FeedFilter, type FeedSource } from "../factories/feed";
import {
  UploadWorkerDoneMsg,
  UploadWorkerErrorMsg,
  UploadWorkerProgressMsg,
  UploadWorkerRequest,
} from "./imageUpload.worker";

/* ------------------------------------------------------------------ */
/* Env                                                                  */
/* ------------------------------------------------------------------ */

const CLOUDINARY_CLOUD_NAME = import.meta.env
  .VITE_CLOUDINARY_CLOUD_NAME as string;
const CLOUDINARY_UPLOAD_PRESET = import.meta.env
  .VITE_CLOUDINARY_UPLOAD_PRESET as string;

/* ------------------------------------------------------------------ */
/* Types                                                                */
/* ------------------------------------------------------------------ */

export interface PaginatedResponse<T> {
  content: T[];
  total?: number;
  page?: number;
  limit?: number;
  totalPages?: number;
}

export interface PostAsset {
  URL: string;
  Type: "image" | "thumb";
}

export interface UploadImagesInput {
  images: File[];
  onProgress?: (progress: Record<number, number>) => void;
}

/* ------------------------------------------------------------------ */
/* Single-file compression + upload (main thread).                     */
/*                                                                       */
/* Used for one-off, single-image flows (e.g. avatar / ID photo         */
/* upload) where spinning up the worker isn't worth it. Bulk post-photo */
/* uploads use the worker path below (useUploadImages) instead — that   */
/* one never calls these directly.                                      */
/* ------------------------------------------------------------------ */

interface CompressTarget {
  maxWidthOrHeight: number;
  quality: number; // 0-1
  maxSizeMB?: number;
}

async function compressWithJSquash(
  file: File,
  target: CompressTarget
): Promise<Blob> {
  // Loaded dynamically so a failed WASM init on an old/low-memory device
  // doesn't break the bundle — we just fall through to the JS fallback.
  const [
    { decode: decodeJpeg },
    { decode: decodePng },
    { encode: encodeWebp },
    { default: resizeMod },
  ] = await Promise.all([
    import("@jsquash/jpeg"),
    import("@jsquash/png"),
    import("@jsquash/webp"),
    import("@jsquash/resize"),
  ]);

  const buffer = await file.arrayBuffer();
  const imageData =
    file.type === "image/png"
      ? await decodePng(buffer)
      : await decodeJpeg(buffer);

  const scale = Math.min(
    1,
    target.maxWidthOrHeight / Math.max(imageData.width, imageData.height)
  );
  const resized =
    scale < 1
      ? await resizeMod(imageData, {
          width: Math.round(imageData.width * scale),
          height: Math.round(imageData.height * scale),
        })
      : imageData;

  const webpBuffer = await encodeWebp(resized, {
    quality: Math.round(target.quality * 100),
  });
  return new Blob([webpBuffer], { type: "image/webp" });
}

async function compressWithFallback(
  file: File,
  target: CompressTarget
): Promise<Blob> {
  return imageCompression(file, {
    maxWidthOrHeight: target.maxWidthOrHeight,
    maxSizeMB: target.maxSizeMB ?? 1,
    useWebWorker: true,
    fileType: "image/webp",
    initialQuality: target.quality,
  });
}

/**
 * Three-tier compression:
 *  1. jSquash (WASM MozJPEG/WebP codecs) — best ratio, needs WASM support.
 *  2. browser-image-compression (canvas + worker) — works on virtually
 *     every phone, including older Android WebViews where WASM is
 *     flaky/slow.
 *  3. Original file, untouched — last resort so the upload can still
 *     proceed.
 */
export async function compressImage(
  file: File,
  target: CompressTarget
): Promise<Blob> {
  try {
    return await compressWithJSquash(file, target);
  } catch {
    try {
      return await compressWithFallback(file, target);
    } catch {
      return file;
    }
  }
}

const CLOUDINARY_UPLOAD_URL = `https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD_NAME}/image/upload`;

/**
 * Unsigned Cloudinary upload with XHR (so we get real progress events —
 * fetch() has no upload-progress API on the main thread).
 */
export function uploadToCloudinary(
  blob: Blob,
  folder: string,
  filename: string,
  onProgress?: (pct: number) => void
): Promise<string> {
  return new Promise<string>((resolve, reject) => {
    const formData = new FormData();
    formData.append("file", blob, filename);
    formData.append("upload_preset", CLOUDINARY_UPLOAD_PRESET);
    formData.append("folder", folder);

    const xhr = new XMLHttpRequest();

    xhr.upload.addEventListener("progress", (e) => {
      if (e.lengthComputable && onProgress) {
        onProgress(Math.min(Math.round((e.loaded / e.total) * 100), 99));
      }
    });

    xhr.addEventListener("load", () => {
      try {
        const data = JSON.parse(xhr.responseText);
        if (xhr.status >= 200 && xhr.status < 300 && data?.secure_url) {
          onProgress?.(100);
          resolve(data.secure_url as string);
        } else {
          reject(new Error(data?.error?.message || "Cloudinary upload failed"));
        }
      } catch {
        reject(new Error("Cloudinary upload failed: invalid response"));
      }
    });

    xhr.addEventListener("error", () =>
      reject(new Error("Cloudinary upload failed: network error"))
    );
    xhr.addEventListener("abort", () =>
      reject(new Error("Cloudinary upload was cancelled"))
    );

    xhr.open("POST", CLOUDINARY_UPLOAD_URL);
    xhr.send(formData);
  });
}

/* ------------------------------------------------------------------ */
/* Feed / infinite feed / details / geo                                */
/* ------------------------------------------------------------------ */

interface UsePostsParams {
  page?: number;
  limit?: number;
  enabled?: boolean;
}

export const usePosts = ({
  page = 1,
  limit = 10,
  enabled = true,
}: UsePostsParams) => {
  return useQuery({
    queryKey: ["posts", "feed", page, limit],
    queryFn: () => feedFactory.fetchPage({ page, limit }),
    placeholderData: keepPreviousData,
    enabled,
  });
};

interface UseInfinitePostsParams {
  limit: number;
  search?: string;
}

export const useInfinitePosts = ({ limit, search }: UseInfinitePostsParams) => {
  const { filters = [] } = useAppStore();
  const trimmedSearch = search?.trim() || "";

  return useInfiniteQuery({
    // Cached pages show instantly; anything older than this refreshes in the background
    staleTime: 1000 * 30,
    // A focus refetch re-requests every loaded page
    refetchOnWindowFocus: false,
    queryKey: ["posts", "infinite", limit, filters, trimmedSearch],
    queryFn: ({ pageParam }) =>
      feedFactory.fetchPage(
        {
          page: pageParam.page,
          limit,
          filters,
          ...(trimmedSearch ? { search: trimmedSearch } : {}),
        },
        pageParam.source
      ),
    initialPageParam: { page: 1 } as { page: number; source?: FeedSource },
    getNextPageParam: (lastPage) => {
      const { page, limit: pageLimit, total } = lastPage.pagination;
      return page * pageLimit < total
        ? { page: page + 1, source: lastPage.source }
        : undefined;
    },
  });
};

/* ------------------------------------------------------------------ */
/* "You may also like": paginated listings similar to a given post    */
/* ------------------------------------------------------------------ */

const PRICE_COLUMN = "(price->>'amount')::numeric";
const NEARBY_RADIUS_M = 3000;

/**
 * Filter sets from most to least specific. All use columns both feed
 * sources support (see scraperFilterOperators in factories/feed.ts).
 */
export const buildSimilarTiers = (post?: Partial<PostI>): FeedFilter[][] => {
  if (!post) return [[]];
  const type: FeedFilter[] = post.type
    ? [{ column: "type", operator: "eq", value: post.type }]
    : [];
  const amount = Number(post.price?.amount);
  const price: FeedFilter[] =
    amount > 0
      ? [
          { column: PRICE_COLUMN, operator: "gte", value: Math.round(amount * 0.6) },
          { column: PRICE_COLUMN, operator: "lte", value: Math.round(amount * 1.5) },
        ]
      : [];
  const lat = post.location?.cordinates?.lat;
  const lon = post.location?.cordinates?.lon;
  const nearby: FeedFilter[] =
    typeof lat === "number" && typeof lon === "number" && !(lat === 0 && lon === 0)
      ? [{ column: "location", operator: "within_radius", value: { lat, lon, radius: NEARBY_RADIUS_M } }]
      : [];
  const bedrooms: FeedFilter[] =
    Number(post.bedrooms) > 0
      ? [{ column: "bedrooms", operator: "gte", value: Number(post.bedrooms) }]
      : [];

  const tiers = [
    [...type, ...price, ...nearby, ...bedrooms], // close match
    [...type, ...price], // same kind, same budget, anywhere
    [...type], // same kind
    [], // anything, so the section is never empty
  ];
  // drop duplicate tiers (e.g. when the post has no location / price)
  const seen = new Set<string>();
  return tiers.filter((t) => {
    const key = JSON.stringify(t);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
};

const postKey = (p: Partial<PostI>) => `${p.source ?? "backend"}-${p.ID}`;

interface SimilarPageParam {
  page: number;
  /** which tier of buildSimilarTiers page 1 settled on */
  tier?: number;
  source?: FeedSource;
}

/**
 * Infinite, paginated "similar listings" for `post`. Page 1 walks the tiers
 * until one returns something other than excluded posts; later pages keep
 * that tier so paging stays consistent. `exclude` = posts already on screen.
 */
export const useSimilarPosts = (
  post: Partial<PostI> | undefined,
  { limit = 6, exclude = [] as Partial<PostI>[], enabled = true } = {}
) => {
  const tiers = useMemo(() => buildSimilarTiers(post), [post]);
  const excludeKeys = useMemo(() => {
    const keys = new Set(exclude.map(postKey));
    if (post?.ID !== undefined) keys.add(postKey(post));
    return keys;
  }, [exclude, post]);

  const query = useInfiniteQuery({
    queryKey: ["posts", "similar", post ? postKey(post) : "none", tiers, limit],
    enabled,
    staleTime: 1000 * 60,
    refetchOnWindowFocus: false,
    initialPageParam: { page: 1 } as SimilarPageParam,
    queryFn: async ({ pageParam }) => {
      if (pageParam.tier !== undefined) {
        const res = await feedFactory.fetchPage(
          { page: pageParam.page, limit, filters: tiers[pageParam.tier] },
          pageParam.source
        );
        return { ...res, tier: pageParam.tier };
      }
      // first page: loosen the filters until something new comes back
      let last: Awaited<ReturnType<typeof feedFactory.fetchPage>> | undefined;
      let lastError: unknown;
      for (let tier = 0; tier < tiers.length; tier++) {
        try {
          const res = await feedFactory.fetchPage({ page: 1, limit, filters: tiers[tier] });
          last = res;
          if (res.data.some((p) => !excludeKeys.has(postKey(p)))) return { ...res, tier };
        } catch (error) {
          // a source may not support a tier (e.g. no location search); try the next one
          lastError = error;
        }
      }
      if (last) return { ...last, tier: tiers.length - 1 };
      throw lastError ?? new Error("No similar listings found.");
    },
    getNextPageParam: (lastPage) => {
      const { page, limit: pageLimit, total } = lastPage.pagination;
      return page * pageLimit < total
        ? { page: page + 1, tier: lastPage.tier, source: lastPage.source }
        : undefined;
    },
  });

  // flatten, drop excluded + duplicates (merged sources can overlap)
  const posts = useMemo(() => {
    const seen = new Set(excludeKeys);
    const out: PostI[] = [];
    query.data?.pages.forEach((page) =>
      page.data.forEach((p) => {
        const key = postKey(p);
        if (seen.has(key)) return;
        seen.add(key);
        out.push(p);
      })
    );
    return out;
  }, [query.data, excludeKeys]);

  return { ...query, posts };
};

export const useGeoData = () => {
  const query = useInfiniteQuery({
    queryKey: ["geo", feedFactory.activeSourceKey()],
    queryFn: ({ pageParam }) => feedFactory.fetchMapPage(pageParam),
    initialPageParam: 1,
    getNextPageParam: (last) => (last.hasMore ? last.page + 1 : undefined),
  });

  const { hasNextPage, isFetchingNextPage, isError, fetchNextPage } = query;

  // Keep pulling pages in the background; the map already shows what's loaded.
  useEffect(() => {
    if (hasNextPage && !isFetchingNextPage && !isError) {
      fetchNextPage();
    }
  }, [hasNextPage, isFetchingNextPage, isError, fetchNextPage]);

  const data = useMemo(
    () => query.data?.pages.flatMap((p) => p.data),
    [query.data]
  );

  return {
    data,
    isError,
    error: query.error,
    isPending: query.isPending,
    isLoadingMore: Boolean(hasNextPage) || isFetchingNextPage,
  };
};

export const usePostDetails = () => {
  const { postId, source = "backend" } = useParams();
  const postSource: FeedSource = source === "tiktok" ? "tiktok" : "backend";
  return useQuery({
    queryKey: ["details", postSource, postId],
    queryFn: () => feedFactory.fetchPostDetails(postId!, postSource),
    enabled: Boolean(postId),
  });
};

/* ------------------------------------------------------------------ */
/* Image upload (worker-backed: compression + Cloudinary upload happen */
/* off the main thread — see imageUpload.worker.ts).                   */
/* ------------------------------------------------------------------ */

let worker: Worker | null = null;
function getWorker(): Worker {
  if (!worker) {
    worker = new Worker(new URL("./imageUpload.worker.ts", import.meta.url), {
      type: "module",
    });
  }
  return worker;
}

export function useUploadImages() {
  return useMutation({
    mutationFn: (input: UploadImagesInput): Promise<PostAsset[]> => {
      return new Promise((resolve, reject) => {
        const w = getWorker();
        const jobId = crypto.randomUUID();
        const progressMap: Record<number, number> = {};

        const handleMessage = (
          e: MessageEvent<
            UploadWorkerProgressMsg | UploadWorkerDoneMsg | UploadWorkerErrorMsg
          >
        ) => {
          const msg = e.data;
          if (msg.jobId !== jobId) return;

          if (msg.type === "progress") {
            progressMap[msg.index] = msg.pct;
            input.onProgress?.({ ...progressMap });
          } else if (msg.type === "done") {
            w.removeEventListener("message", handleMessage);
            resolve(msg.assets as PostAsset[]);
          } else if (msg.type === "error") {
            w.removeEventListener("message", handleMessage);
            reject(new Error(msg.error));
          }
        };

        w.addEventListener("message", handleMessage);

        const req: UploadWorkerRequest = {
          type: "upload",
          jobId,
          images: input.images.map((file, index) => ({ file, index })),
          cloudName: CLOUDINARY_CLOUD_NAME,
          uploadPreset: CLOUDINARY_UPLOAD_PRESET,
        };
        w.postMessage(req);
      });
    },
  });
}

/* ------------------------------------------------------------------ */
/* Create post — called once on final submit, using assets that were   */
/* already uploaded via useUploadImages.                               */
/* ------------------------------------------------------------------ */

export function useCreatePost() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: PostI) => {
      return await Post<PostI, unknown>("/posts", input);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["posts"] });
    },
  });
}
