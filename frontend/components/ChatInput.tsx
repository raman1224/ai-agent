// // "use client";

// // import { useEffect, useRef, useState } from "react";
// // import axios from "axios";

// // import {
// //   Code2,
// //   Globe,
// //   ImageIcon,
// //   MessageSquare,
// //   Mic,
// //   MicOff,
// //   Paperclip,
// //   Send,
// //   Zap,
// //   Loader2,
// // } from "lucide-react";

// // import sendMessage from "@/features/sendMessage";
// // import { addMessages, setArtifacts } from "@/redux/messageSlice";
// // import { useAppDispatch, useAppSelector } from "@/redux/hooks";

// // import { createConversation } from "@/features/createConversation";
// // import {
// //   addConversation,
// //   setConvTitle,
// //   setSelectedConversation,
// // } from "@/redux/conversationSlice";

// // import { updateConversation } from "@/features/uploadConversation";

// // const agents = [
// //   { id: "auto", label: "Auto", icon: Zap },
// //   { id: "chat", label: "Chat", icon: MessageSquare },
// //   { id: "coding", label: "Coding", icon: Code2 },
// //   // { id: "pdf", label: "PDF", icon: FileText },
// //   // { id: "ppt", label: "PPT", icon: Presentation },
// //   { id: "image", label: "Image", icon: ImageIcon },
// //   { id: "search", label: "Search", icon: Globe },
// // ];

// // type SpeechRecognitionResult = {
// //   transcript: string;
// // };

// // type SpeechRecognitionEvent = {
// //   resultIndex: number;
// //   results: ArrayLike<ArrayLike<SpeechRecognitionResult>>;
// // };

// // type SpeechRecognitionInstance = {
// //   lang: string;
// //   interimResults: boolean;
// //   continuous: boolean;
// //   onresult: ((event: SpeechRecognitionEvent) => void) | null;
// //   onend: (() => void) | null;
// //   onerror: (() => void) | null;
// //   start: () => void;
// //   stop: () => void;
// // };

// // type SpeechRecognitionConstructor = new () => SpeechRecognitionInstance;

// // declare global {
// //   interface Window {
// //     SpeechRecognition?: SpeechRecognitionConstructor;
// //     webkitSpeechRecognition?: SpeechRecognitionConstructor;
// //   }
// // }

// // function ChatInput() {
// //   const [value, setValue] = useState("");
// //   const [isSending, setIsSending] = useState(false);
// //   const [sendError, setSendError] = useState("");
// //   const [selectedAgent, setSelectedAgent] = useState("Auto");
// //   const [listening, setListening] = useState(false);

// //   const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);

// //   const dispatch = useAppDispatch();

// //   const selectedConversation = useAppSelector(
// //     (state) => state.conversation.selectedConversation,
// //   );

// //   const userData = useAppSelector((state) => state.user.userData);

// //   const guestConversationIdRef = useRef<string | null>(null);

// //   useEffect(() => {
// //     const handleNewChat = () => {
// //       guestConversationIdRef.current = null;
// //     };

// //     window.addEventListener("new-chat", handleNewChat);

// //     return () => {
// //       window.removeEventListener("new-chat", handleNewChat);
// //     };
// //   }, []);

// //   // Speech recognition setup
// //   useEffect(() => {
// //     const SpeechRecognition =
// //       window.SpeechRecognition || window.webkitSpeechRecognition;

// //     if (!SpeechRecognition) return;

// //     const recognition = new SpeechRecognition();

// //     recognition.lang = "en-US";
// //     recognition.interimResults = true;
// //     recognition.continuous = true;

// //     recognition.onresult = (event) => {
// //       let transcript = "";

// //       for (
// //         let index = event.resultIndex;
// //         index < event.results.length;
// //         index++
// //       ) {
// //         transcript += event.results[index][0].transcript;
// //       }

// //       setValue((previous) => {
// //         const finalTranscript = transcript.trim();

// //         return previous
// //           ? `${previous.replace(/\s+$/, "")} ${finalTranscript}`
// //           : finalTranscript;
// //       });
// //     };

// //     recognition.onend = () => {
// //       setListening(false);
// //     };

// //     recognition.onerror = () => {
// //       setListening(false);
// //     };

// //     recognitionRef.current = recognition;

// //     return () => {
// //       recognition.stop();
// //       recognitionRef.current = null;
// //     };
// //   }, []);

// //   const toggleMic = () => {
// //     const recognition = recognitionRef.current;

// //     if (!recognition) {
// //       alert("Speech recognition is not supported in this browser.");
// //       return;
// //     }

// //     if (listening) {
// //       recognition.stop();
// //       setListening(false);
// //     } else {
// //       try {
// //         recognition.start();
// //         setListening(true);
// //       } catch (error) {
// //         console.error("Speech recognition failed:", error);
// //       }
// //     }
// //   };
// //   const handleSendMessage = async () => {
// //     const prompt = value.trim();

// //     if (!prompt || isSending) return;

// //     if (listening) {
// //       recognitionRef.current?.stop();
// //       setListening(false);
// //     }

// //     setIsSending(true);
// //     setSendError("");
// //     setValue("");

// //     try {
// //       let conversationId: string;

// //       if (userData) {
// //         // LOGGED-IN USER
// //         let conversation = selectedConversation;

// //         if (!conversation) {
// //           conversation = await createConversation();

// //           dispatch(setSelectedConversation(conversation));
// //           dispatch(addConversation(conversation));
// //         }

// //         if (conversation.title === "New Chat") {
// //           const title = prompt.slice(0, 40);

// //           await updateConversation({
// //             id: conversation._id,
// //             title,
// //           });

// //           dispatch(
// //             setConvTitle({
// //               conversationId: conversation._id,
// //               title,
// //             }),
// //           );
// //         }

// //         conversationId = conversation._id;
// //       } else {
// //         // GUEST USER
// //         // Reuse the same ID for messages in this guest conversation.
// //         if (!guestConversationIdRef.current) {
// //           guestConversationIdRef.current = crypto.randomUUID();
// //         }

// //         conversationId = guestConversationIdRef.current;
// //       }

// //       // Display the user message immediately in Redux.
// //       dispatch(
// //         addMessages({
// //           role: "user",
// //           content: prompt,
// //           images: [],
// //           artifacts: [],
// //         }),
// //       );

// //       const payload = {
// //         prompt,
// //         conversationId,
// //         agent: selectedAgent.toLowerCase(),
// //       };

// //       const data = await sendMessage(payload);

// //       dispatch(setArtifacts(data.artifacts || []));

// //       dispatch(
// //         addMessages({
// //           role: "assistant",
// //           content: data.answer,
// //           images: data.images ?? [],
// //           artifacts: data.artifacts ?? [],
// //         }),
// //       );
// //     } catch (error) {
// //       console.error("Failed to send message:", error);
// //       setValue(prompt);
// //       const responseMessage = axios.isAxiosError<{ message?: unknown }>(error)
// //         ? error.response?.data?.message
// //         : null;
// //       setSendError(
// //         typeof responseMessage === "string"
// //           ? responseMessage
// //           : "Unable to send your message. Check the backend services and try again.",
// //       );
// //     } finally {
// //       setIsSending(false);
// //     }
// //   };

// //   return (
// //     <div className="shrink-0 px-3 pb-3 pt-2 sm:px-5 sm:pb-5">
// //       <div className="mx-auto w-full max-w-3xl">
// //         {/* Agent selector */}
// //         <div className="mb-3 flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
// //           <span className="mr-1 shrink-0 text-xs text-zinc-500">Mode</span>

// //           {agents.map((agent) => {
// //             const isActive = selectedAgent === agent.label;
// //             const Icon = agent.icon;

// //             return (
// //               <button
// //                 key={agent.id}
// //                 type="button"
// //                 onClick={() => setSelectedAgent(agent.label)}
// //                 disabled={isSending}
// //                 aria-pressed={isActive}
// //                 className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium transition-colors ${
// //                   isActive
// //                     ? "border-indigo-400/30 bg-indigo-500/15 text-indigo-300"
// //                     : "border-white/[0.07] bg-[#191a20] text-zinc-400 hover:border-white/15 hover:bg-[#22232a] hover:text-white"
// //                 } disabled:cursor-not-allowed disabled:opacity-50`}
// //               >
// //                 <Icon size={14} />
// //                 {agent.label}
// //               </button>
// //             );
// //           })}
// //         </div>

// //         {/* Input box */}
// //         <div className="overflow-hidden rounded-2xl border border-white/[0.10] bg-[#191a20] shadow-lg transition-colors focus-within:border-indigo-400/40">
// //           {sendError && (
// //             <p role="alert" className="px-4 pt-3 text-sm text-red-300">
// //               {sendError}
// //             </p>
// //           )}

// //           <textarea
// //             value={value}
// //             onChange={(e) => setValue(e.target.value)}
// //             onKeyDown={(e) => {
// //               if (e.key === "Enter" && !e.shiftKey) {
// //                 e.preventDefault();
// //                 handleSendMessage();
// //               }
// //             }}
// //             placeholder="Message DANGOL AI..."
// //             rows={3}
// //             disabled={isSending}
// //             aria-label="Message DANGOL AI"
// //             className="max-h-48 min-h-[85px] w-full resize-y bg-transparent px-4 py-4 text-sm leading-6 text-zinc-100 outline-none placeholder:text-zinc-500 disabled:opacity-60 sm:px-5"
// //           />

// //           <div className="flex items-center justify-between border-t border-white/[0.06] px-3 py-3 sm:px-4">
// //             <div className="flex items-center gap-1">
// //               <button
// //                 type="button"
// //                 disabled
// //                 title="Attachments coming soon"
// //                 aria-label="Attachments coming soon"
// //                 className="cursor-not-allowed rounded-lg p-2 text-zinc-600"
// //               >
// //                 <Paperclip size={17} />
// //               </button>

// //               <button
// //                 type="button"
// //                 onClick={toggleMic}
// //                 disabled={isSending}
// //                 title={listening ? "Stop recording" : "Start voice input"}
// //                 aria-label={listening ? "Stop recording" : "Start voice input"}
// //                 aria-pressed={listening}
// //                 className={`rounded-lg p-2 transition-colors ${
// //                   listening
// //                     ? "bg-red-500/15 text-red-400 hover:bg-red-500/25"
// //                     : "text-zinc-500 hover:bg-white/[0.06] hover:text-zinc-200"
// //                 } disabled:cursor-not-allowed disabled:opacity-40`}
// //               >
// //                 {listening ? <Mic size={17} /> : <MicOff size={17} />}
// //               </button>

// //               {listening && (
// //                 <span className="ml-1 flex items-center gap-1.5 text-[10px] text-red-400">
// //                   <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-red-400" />
// //                   Listening
// //                 </span>
// //               )}

// //               <span className="ml-2 hidden text-[11px] text-zinc-600 sm:block">
// //                 Shift + Enter for a new line
// //               </span>
// //             </div>

// //             <button
// //               type="button"
// //               onClick={handleSendMessage}
// //               disabled={!value.trim() || isSending}
// //               aria-label="Send message"
// //               className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-500 text-white transition-colors hover:bg-indigo-400 disabled:cursor-not-allowed disabled:bg-zinc-700 disabled:text-zinc-500"
// //             >
// //               {isSending ? (
// //                 <Loader2 size={17} className="animate-spin" />
// //               ) : (
// //                 <Send size={17} />
// //               )}
// //             </button>
// //           </div>



// "use client";
// import sendPdf from "@/features/sendPdf";
// import { useEffect, useRef, useState } from "react";
// import axios from "axios";
// import sendVision from "@/features/sendVision";
// import { useImageAttachments } from "@/hooks/useImageAttachments";
// import AttachmentPreviews from "@/components/AttachmentPreviews";
// import {
//   Code2,
//   Globe,
//   ImageIcon,
//   MessageSquare,
//   Mic,
//   MicOff,
//   Paperclip,
//   Send,
//   Zap,
//   Loader2,
//   FileText,
// X
// } from "lucide-react";

// import sendMessage from "@/features/sendMessage";
// import { addMessages, setArtifacts } from "@/redux/messageSlice";
// import { useAppDispatch, useAppSelector } from "@/redux/hooks";

// import { createConversation } from "@/features/createConversation";
// import {
//   addConversation,
//   setConvTitle,
//   setSelectedConversation,
// } from "@/redux/conversationSlice";

// import { updateConversation } from "@/features/uploadConversation";

// const agents = [
//   { id: "auto", label: "Auto", icon: Zap },
//   { id: "chat", label: "Chat", icon: MessageSquare },
//   { id: "coding", label: "Coding", icon: Code2 },
//   { id: "pdf", label: "PDF", icon: FileText },
//   // { id: "ppt", label: "PPT", icon: Presentation },
//   { id: "image", label: "Image", icon: ImageIcon },
//   { id: "search", label: "Search", icon: Globe },
// ];

// type SpeechRecognitionResult = {
//   transcript: string;
// };

// type SpeechRecognitionEvent = {
//   resultIndex: number;
//   results: ArrayLike<ArrayLike<SpeechRecognitionResult>>;
// };

// type SpeechRecognitionInstance = {
//   lang: string;
//   interimResults: boolean;
//   continuous: boolean;
//   onresult: ((event: SpeechRecognitionEvent) => void) | null;
//   onend: (() => void) | null;
//   onerror: (() => void) | null;
//   start: () => void;
//   stop: () => void;
// };

// type SpeechRecognitionConstructor = new () => SpeechRecognitionInstance;

// declare global {
//   interface Window {
//     SpeechRecognition?: SpeechRecognitionConstructor;
//     webkitSpeechRecognition?: SpeechRecognitionConstructor;
//   }
// }

// function ChatInput() {
//   const [value, setValue] = useState("");
//   const [isSending, setIsSending] = useState(false);
//   // const [sendError, setSendError] = useState("");
//   const [selectedAgentPreference, setSelectedAgentPreference] = useState("Auto");
//   const [listening, setListening] = useState(false);

//   const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);

//   const dispatch = useAppDispatch();

//   const selectedConversation = useAppSelector(
//     (state) => state.conversation.selectedConversation,
//   );

//   const userData = useAppSelector((state) => state.user.userData);
// const fileInputRef = useRef<HTMLInputElement | null>(null);

// // const pdfInputRef = useRef<HTMLInputElement | null>(null);
// // const [pdfFile, setPdfFile] = useState<File | null>(null);

// const [sendError, setSendError] = useState<string | null>(null);

// const {
//   attachments,
//   error: attachError,
//   isDragging,
//   addFiles,
//   remove: removeAttachment,
//   reset: resetAttachments,
//   dropHandlers,
// } = useImageAttachments();

// const selectedAgent = attachments.length > 0 ? "Image" : selectedAgentPreference;


//   const guestConversationIdRef = useRef<string | null>(null);

//   useEffect(() => {
//     const handleNewChat = () => {
//       guestConversationIdRef.current = null;
//     };

//     window.addEventListener("new-chat", handleNewChat);

//     return () => {
//       window.removeEventListener("new-chat", handleNewChat);
//     };
//   }, []);

//   // Speech recognition setup
//   useEffect(() => {
//     const SpeechRecognition =
//       window.SpeechRecognition || window.webkitSpeechRecognition;

//     if (!SpeechRecognition) return;

//     const recognition = new SpeechRecognition();

//     recognition.lang = "en-US";
//     recognition.interimResults = true;
//     recognition.continuous = true;

//     recognition.onresult = (event) => {
//       let transcript = "";

//       for (
//         let index = event.resultIndex;
//         index < event.results.length;
//         index++
//       ) {
//         transcript += event.results[index][0].transcript;
//       }

//       setValue((previous) => {
//         const finalTranscript = transcript.trim();

//         return previous
//           ? `${previous.replace(/\s+$/, "")} ${finalTranscript}`
//           : finalTranscript;
//       });
//     };

//     recognition.onend = () => {
//       setListening(false);
//     };

//     recognition.onerror = () => {
//       setListening(false);
//     };

//     recognitionRef.current = recognition;

//     return () => {
//       recognition.stop();
//       recognitionRef.current = null;
//     };
//   }, []);

//   const toggleMic = () => {
//     const recognition = recognitionRef.current;

//     if (!recognition) {
//       alert("Speech recognition is not supported in this browser.");
//       return;
//     }

//     if (listening) {
//       recognition.stop();
//       setListening(false);
//     } else {
//       try {
//         recognition.start();
//         setListening(true);
//       } catch (error) {
//         console.error("Speech recognition failed:", error);
//       }
//     }
//   };
// const handleSendMessage = async () => {
//   const prompt = value.trim();
//   const hasImages = attachments.length > 0;

//   if ((!prompt && !hasImages) || isSending) return;

//   setSendError(null);

//   if (selectedAgent === "Image" && !hasImages) {
//     setSendError("Attach an image (or paste one with Ctrl + V) to use Image mode.");
//     return;
//   }

//   if (hasImages && !userData) {
//     setSendError("Please log in to analyze images.");
//     return;
//   }

//   if (listening) {
//     recognitionRef.current?.stop();
//     setListening(false);
//   }

//   setIsSending(true);
//   setValue("");

//   try {
//     let conversationId: string;

//     if (userData) {
//       let conversation = selectedConversation;

//       if (!conversation) {
//         conversation = await createConversation();
//         dispatch(setSelectedConversation(conversation));
//         dispatch(addConversation(conversation));
//       }

//       if (conversation.title === "New Chat") {
//         const title = (prompt || "Image analysis").slice(0, 40);

//         await updateConversation({ id: conversation._id, title });
//         dispatch(setConvTitle({ conversationId: conversation._id, title }));
//       }

//       conversationId = conversation._id;
//     } else {
//       if (!guestConversationIdRef.current) {
//         guestConversationIdRef.current = crypto.randomUUID();
//       }
//       conversationId = guestConversationIdRef.current;
//     }

//     dispatch(
//       addMessages({
//         role: "user",
//         content: prompt,
//         images: attachments.map((item) => item.previewUrl),
//         artifacts: [],
//       })
//     );

//     const data = hasImages
//       ? await sendVision({
//           prompt,
//           conversationId,
//           files: attachments.map((item) => item.file),
//         })
//       : await sendMessage({
//           prompt,
//           conversationId,
//           agent: selectedAgent.toLowerCase(),
//         });

//     if (hasImages) resetAttachments();

//     dispatch(setArtifacts(data.artifacts || []));

//     dispatch(
//       addMessages({
//         role: "assistant",
//         content: data.answer,
//         images: data.images ?? [],
//         artifacts: data.artifacts ?? [],
//       })
//     );
//   } catch (error) {
//     console.error("Failed to send message:", error);
//     setSendError(error instanceof Error ? error.message : "Failed to send message.");
//     setValue(prompt);
//   } finally {
//     setIsSending(false);
//   }
// };

//   // const handleSendMessage = async () => {
//   //   const prompt = value.trim();

//   //   if (!prompt || isSending) return;

//   //   if (listening) {
//   //     recognitionRef.current?.stop();
//   //     setListening(false);
//   //   }

//   //   setIsSending(true);
//   //   setSendError("");
//   //   setValue("");

//   //   try {
//   //     let conversationId: string;

//   //     if (userData) {
//   //       // LOGGED-IN USER
//   //       let conversation = selectedConversation;

//   //       if (!conversation) {
//   //         conversation = await createConversation();

//   //         dispatch(setSelectedConversation(conversation));
//   //         dispatch(addConversation(conversation));
//   //       }

//   //       if (conversation.title === "New Chat") {
//   //         const title = prompt.slice(0, 40);

//   //         await updateConversation({
//   //           id: conversation._id,
//   //           title,
//   //         });

//   //         dispatch(
//   //           setConvTitle({
//   //             conversationId: conversation._id,
//   //             title,
//   //           }),
//   //         );
//   //       }

//   //       conversationId = conversation._id;
//   //     } else {
//   //       // GUEST USER
//   //       // Reuse the same ID for messages in this guest conversation.
//   //       if (!guestConversationIdRef.current) {
//   //         guestConversationIdRef.current = crypto.randomUUID();
//   //       }

//   //       conversationId = guestConversationIdRef.current;
//   //     }

//   //     // Display the user message immediately in Redux.
//   //     dispatch(
//   //       addMessages({
//   //         role: "user",
//   //         content: prompt,
//   //         images: [],
//   //         artifacts: [],
//   //       }),
//   //     );

//   //     const payload = {
//   //       prompt,
//   //       conversationId,
//   //       agent: selectedAgent.toLowerCase(),
//   //     };

//   //     const data = await sendMessage(payload);

//   //     dispatch(setArtifacts(data.artifacts || []));

//   //     dispatch(
//   //       addMessages({
//   //         role: "assistant",
//   //         content: data.answer,
//   //         images: data.images ?? [],
//   //         artifacts: data.artifacts ?? [],
//   //       }),
//   //     );
//   //   } catch (error) {
//   //     console.error("Failed to send message:", error);
//   //     setValue(prompt);
//   //     const responseMessage = axios.isAxiosError<{ message?: unknown }>(error)
//   //       ? error.response?.data?.message
//   //       : null;
//   //     setSendError(
//   //       typeof responseMessage === "string"
//   //         ? responseMessage
//   //         : "Unable to send your message. Check the backend services and try again.",
//   //     );
//   //   } finally {
//   //     setIsSending(false);
//   //   }
//   // };

//   return (
//     <div className="shrink-0 px-3 pb-3 pt-2 sm:px-5 sm:pb-5">
//       <div className="mx-auto w-full max-w-3xl">
//         {/* Agent selector */}
//         <div className="mb-3 flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
//           <span className="mr-1 shrink-0 text-xs text-zinc-500">Mode</span>

//           {agents.map((agent) => {
//             const isActive = selectedAgent === agent.label;
//             const Icon = agent.icon;

//             return (
//               <button
//                 key={agent.id}
//                 type="button"
//                 onClick={() => setSelectedAgentPreference(agent.label)}
//                 disabled={isSending}
//                 aria-pressed={isActive}
//                 className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium transition-colors ${
//                   isActive
//                     ? "border-indigo-400/30 bg-indigo-500/15 text-indigo-300"
//                     : "border-white/[0.07] bg-[#191a20] text-zinc-400 hover:border-white/15 hover:bg-[#22232a] hover:text-white"
//                 } disabled:cursor-not-allowed disabled:opacity-50`}
//               >
//                 <Icon size={14} />
//                 {agent.label}
//               </button>
//             );
//           })}
//         </div>

//         {/* Input box */}
//         <div
//   {...dropHandlers}
//   className={`overflow-hidden rounded-2xl border bg-[#191a20] shadow-lg transition-colors focus-within:border-indigo-400/40 ${
//     isDragging
//       ? "border-indigo-400/70 ring-2 ring-indigo-400/30"
//       : "border-white/[0.10]"
//   }`}
// >
//   <AttachmentPreviews
//     attachments={attachments}
//     onRemove={removeAttachment}
//     disabled={isSending}
//   />

//   <input
//     ref={fileInputRef}
//     type="file"
//     accept="image/jpeg,image/png,image/webp"
//     multiple
//     hidden
//     onChange={(event) => {
//       addFiles(Array.from(event.target.files ?? []));
//       event.target.value = "";
//     }}
//   />

//         {/* <div className="overflow-hidden rounded-2xl border border-white/[0.10] bg-[#191a20] shadow-lg transition-colors focus-within:border-indigo-400/40"> */}
//           {sendError && (
//             <p role="alert" className="px-4 pt-3 text-sm text-red-300">
//               {sendError}
//             </p>
//           )}

//           <textarea
//             value={value}
//             onChange={(e) => setValue(e.target.value)}
//             onKeyDown={(e) => {
//               if (e.key === "Enter" && !e.shiftKey) {
//                 e.preventDefault();
//                 handleSendMessage();
//               }
//             }}
//             placeholder="Message DANGOL AI..."
//             rows={3}
//             disabled={isSending}
//             aria-label="Message DANGOL AI"
//             className="max-h-48 min-h-[85px] w-full resize-y bg-transparent px-4 py-4 text-sm leading-6 text-zinc-100 outline-none placeholder:text-zinc-500 disabled:opacity-60 sm:px-5"
//           />

//           <div className="flex items-center justify-between border-t border-white/[0.06] px-3 py-3 sm:px-4">
//             <div className="flex items-center gap-1">
//             <button
//   type="button"
//   onClick={() => fileInputRef.current?.click()}
//   disabled={isSending}
//   title="Attach images"
//   aria-label="Attach images"
//   className="rounded-lg p-2 text-zinc-500 transition-colors hover:bg-white/[0.06] hover:text-zinc-200 disabled:cursor-not-allowed disabled:opacity-40"
// >
//   <Paperclip size={17} />
// </button>

//               <button
//                 type="button"
//                 onClick={toggleMic}
//                 disabled={isSending}
//                 title={listening ? "Stop recording" : "Start voice input"}
//                 aria-label={listening ? "Stop recording" : "Start voice input"}
//                 aria-pressed={listening}
//                 className={`rounded-lg p-2 transition-colors ${
//                   listening
//                     ? "bg-red-500/15 text-red-400 hover:bg-red-500/25"
//                     : "text-zinc-500 hover:bg-white/[0.06] hover:text-zinc-200"
//                 } disabled:cursor-not-allowed disabled:opacity-40`}
//               >
//                 {listening ? <Mic size={17} /> : <MicOff size={17} />}
//               </button>

//               {listening && (
//                 <span className="ml-1 flex items-center gap-1.5 text-[10px] text-red-400">
//                   <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-red-400" />
//                   Listening
//                 </span>
//               )}

//               <span className="ml-2 hidden text-[11px] text-zinc-600 sm:block">
//                 Shift + Enter for a new line
//               </span>
//             </div>

//             <button
//               type="button"
//               onClick={handleSendMessage}
// disabled={(!value.trim() && attachments.length === 0) || isSending}              aria-label="Send message"
//               className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-500 text-white transition-colors hover:bg-indigo-400 disabled:cursor-not-allowed disabled:bg-zinc-700 disabled:text-zinc-500"
//             >
//               {isSending ? (
//                 <Loader2 size={17} className="animate-spin" />
//               ) : (
//                 <Send size={17} />
//               )}
//             </button>
//           </div>
//         </div>
// {(sendError || attachError) && (
//   <p role="alert" className="mt-2 text-center text-xs text-red-400">
//     {sendError ?? attachError}
//   </p>
// )}
// {isSending && attachments.length > 0 && (
//   <p className="mt-2 text-center text-xs text-zinc-500">Analyzing image…</p>
// )}
//         <p className="mt-3 text-center text-[10px] text-zinc-600 sm:text-[11px]">
//           DANGOL AI can make mistakes. Check important information.
//         </p>
//       </div>
//     </div>
//   );
// }

// export default ChatInput;


"use client";

import { useEffect, useRef, useState } from "react";

import {
  Code2,
  FileText,
  Globe,
  ImageIcon,
  Loader2,
  MessageSquare,
  Mic,
  MicOff,
  Paperclip,
  Presentation,
  Send,
  X,
  Zap,
} from "lucide-react";

import AttachmentPreviews from "@/components/AttachmentPreviews";
import { createConversation } from "@/features/createConversation";
import sendMessage from "@/features/sendMessage";
import sendPdf from "@/features/sendPdf";
import sendVision from "@/features/sendVision";
import { updateConversation } from "@/features/uploadConversation";
import { useImageAttachments } from "@/hooks/useImageAttachments";
import {
  addConversation,
  setConvTitle,
  setSelectedConversation,
} from "@/redux/conversationSlice";
import { useAppDispatch, useAppSelector } from "@/redux/hooks";
import { addMessages, setArtifacts } from "@/redux/messageSlice";

const agents = [
  { id: "auto", label: "Auto", icon: Zap },
  { id: "chat", label: "Chat", icon: MessageSquare },
  { id: "coding", label: "Coding", icon: Code2 },
  { id: "pdf", label: "PDF", icon: FileText },
  { id: "ppt", label: "PPT", icon: Presentation },
  { id: "image", label: "Image", icon: ImageIcon },
  { id: "search", label: "Search", icon: Globe },
];

const MAX_PDF_MB = 4;

type SpeechRecognitionResult = {
  transcript: string;
};

type SpeechRecognitionEvent = {
  resultIndex: number;
  results: ArrayLike<ArrayLike<SpeechRecognitionResult>>;
};

type SpeechRecognitionInstance = {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((event: SpeechRecognitionEvent) => void) | null;
  onend: (() => void) | null;
  onerror: (() => void) | null;
  start: () => void;
  stop: () => void;
};

type SpeechRecognitionConstructor = new () => SpeechRecognitionInstance;

declare global {
  interface Window {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  }
}

function ChatInput() {
  const [value, setValue] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [selectedAgentPreference, setSelectedAgentPreference] = useState("Auto");
  const [listening, setListening] = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);
  const [pdfFile, setPdfFile] = useState<File | null>(null);

  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const pdfInputRef = useRef<HTMLInputElement | null>(null);
  const guestConversationIdRef = useRef<string | null>(null);

  const dispatch = useAppDispatch();

  const selectedConversation = useAppSelector(
    (state) => state.conversation.selectedConversation,
  );
  const userData = useAppSelector((state) => state.user.userData);

  const {
    attachments,
    error: attachError,
    isDragging,
    addFiles,
    remove: removeAttachment,
    reset: resetAttachments,
    dropHandlers,
  } = useImageAttachments();

  // फोटो जोडिएपछि स्वतः Image mode
  const selectedAgent =
    attachments.length > 0 ? "Image" : selectedAgentPreference;

  const attachTitle =
    selectedAgent === "PDF" ? "Attach a PDF" : "Attach images";

  const handleAttachClick = () => {
    if (selectedAgent === "PDF") {
      pdfInputRef.current?.click();
    } else {
      fileInputRef.current?.click();
    }
  };

  const handlePdfPick = (picked: File | undefined) => {
    if (!picked) return;

    if (picked.type !== "application/pdf") {
      setSendError("Please choose a PDF file.");
      return;
    }

    if (picked.size > MAX_PDF_MB * 1024 * 1024) {
      setSendError(`The PDF must be under ${MAX_PDF_MB} MB.`);
      return;
    }

    setSendError(null);
    setPdfFile(picked);
    setSelectedAgentPreference("PDF");
  };

  useEffect(() => {
    const handleNewChat = () => {
      guestConversationIdRef.current = null;
    };

    window.addEventListener("new-chat", handleNewChat);

    return () => {
      window.removeEventListener("new-chat", handleNewChat);
    };
  }, []);

  // Speech recognition setup
  useEffect(() => {
    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;

    if (!SpeechRecognition) return;

    const recognition = new SpeechRecognition();

    recognition.lang = "en-US";
    recognition.interimResults = true;
    recognition.continuous = true;

    recognition.onresult = (event) => {
      let transcript = "";

      for (
        let index = event.resultIndex;
        index < event.results.length;
        index++
      ) {
        transcript += event.results[index][0].transcript;
      }

      setValue((previous) => {
        const finalTranscript = transcript.trim();

        return previous
          ? `${previous.replace(/\s+$/, "")} ${finalTranscript}`
          : finalTranscript;
      });
    };

    recognition.onend = () => {
      setListening(false);
    };

    recognition.onerror = () => {
      setListening(false);
    };

    recognitionRef.current = recognition;

    return () => {
      recognition.stop();
      recognitionRef.current = null;
    };
  }, []);

  const toggleMic = () => {
    const recognition = recognitionRef.current;

    if (!recognition) {
      alert("Speech recognition is not supported in this browser.");
      return;
    }

    if (listening) {
      recognition.stop();
      setListening(false);
    } else {
      try {
        recognition.start();
        setListening(true);
      } catch (error) {
        console.error("Speech recognition failed:", error);
      }
    }
  };

  const handleSendMessage = async () => {
    const prompt = value.trim();
    const hasImages = attachments.length > 0;
    const pdf = pdfFile;
    const hasPdf = pdf !== null;

    if ((!prompt && !hasImages && !hasPdf) || isSending) return;

    setSendError(null);

    if (selectedAgent === "Image" && !hasImages) {
      setSendError(
        "Attach an image (or paste one with Ctrl + V) to use Image mode.",
      );
      return;
    }

    if (hasImages && hasPdf) {
      setSendError("Please send images and a PDF separately.");
      return;
    }

    if ((hasImages || hasPdf) && !userData) {
      setSendError("Please log in to upload files.");
      return;
    }

    if (listening) {
      recognitionRef.current?.stop();
      setListening(false);
    }

    setIsSending(true);
    setValue("");

    try {
      let conversationId: string;

      if (userData) {
        let conversation = selectedConversation;

        if (!conversation) {
          conversation = await createConversation();
          dispatch(setSelectedConversation(conversation));
          dispatch(addConversation(conversation));
        }

        if (conversation.title === "New Chat") {
          const title = (prompt || pdf?.name || "Image analysis").slice(0, 40);

          await updateConversation({ id: conversation._id, title });
          dispatch(setConvTitle({ conversationId: conversation._id, title }));
        }

        conversationId = conversation._id;
      } else {
        if (!guestConversationIdRef.current) {
          guestConversationIdRef.current = crypto.randomUUID();
        }
        conversationId = guestConversationIdRef.current;
      }

      dispatch(
        addMessages({
          role: "user",
          content: pdf
            ? `📎 ${pdf.name}${prompt ? `\n\n${prompt}` : ""}`
            : prompt,
          images: attachments.map((item) => item.previewUrl),
          artifacts: [],
        }),
      );

      const data = hasImages
        ? await sendVision({
            prompt,
            conversationId,
            files: attachments.map((item) => item.file),
          })
        : pdf
          ? await sendPdf({ prompt, conversationId, file: pdf })
          : await sendMessage({
              prompt,
              conversationId,
              agent: selectedAgent.toLowerCase(),
            });

      if (hasImages) resetAttachments();
      if (pdf) setPdfFile(null);

      dispatch(setArtifacts(data.artifacts || []));

      dispatch(
        addMessages({
          role: "assistant",
          content: data.answer,
          images: data.images ?? [],
          artifacts: data.artifacts ?? [],
        }),
      );
    } catch (error) {
      console.error("Failed to send message:", error);
      setSendError(
        error instanceof Error ? error.message : "Failed to send message.",
      );
      setValue(prompt);
    } finally {
      setIsSending(false);
    }
  };

  const canSend = Boolean(value.trim()) || attachments.length > 0 || pdfFile !== null;

  return (
    <div className="shrink-0 px-3 pb-3 pt-2 sm:px-5 sm:pb-5">
      <div className="mx-auto w-full max-w-3xl">
        {/* Agent selector */}
        <div className="mb-3 flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
          <span className="mr-1 shrink-0 text-xs text-zinc-500">Mode</span>

          {agents.map((agent) => {
            const isActive = selectedAgent === agent.label;
            const Icon = agent.icon;

            return (
              <button
                key={agent.id}
                type="button"
                onClick={() => setSelectedAgentPreference(agent.label)}
                disabled={isSending}
                aria-pressed={isActive}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium transition-colors ${
                  isActive
                    ? "border-indigo-400/30 bg-indigo-500/15 text-indigo-300"
                    : "border-white/[0.07] bg-[#191a20] text-zinc-400 hover:border-white/15 hover:bg-[#22232a] hover:text-white"
                } disabled:cursor-not-allowed disabled:opacity-50`}
              >
                <Icon size={14} />
                {agent.label}
              </button>
            );
          })}
        </div>

        {/* Input box */}
        <div
          {...dropHandlers}
          className={`overflow-hidden rounded-2xl border bg-[#191a20] shadow-lg transition-colors focus-within:border-indigo-400/40 ${
            isDragging
              ? "border-indigo-400/70 ring-2 ring-indigo-400/30"
              : "border-white/[0.10]"
          }`}
        >
          <AttachmentPreviews
            attachments={attachments}
            onRemove={removeAttachment}
            disabled={isSending}
          />

          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            multiple
            hidden
            onChange={(event) => {
              addFiles(Array.from(event.target.files ?? []));
              event.target.value = "";
            }}
          />

          <input
            ref={pdfInputRef}
            type="file"
            accept="application/pdf"
            hidden
            onChange={(event) => {
              handlePdfPick(event.target.files?.[0]);
              event.target.value = "";
            }}
          />

          {pdfFile && (
            <div className="flex px-4 pt-3 sm:px-5">
              <span className="inline-flex max-w-full items-center gap-2 rounded-lg border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs text-zinc-300">
                <FileText size={14} className="shrink-0 text-indigo-300" />
                <span className="truncate">{pdfFile.name}</span>
                <button
                  type="button"
                  onClick={() => setPdfFile(null)}
                  disabled={isSending}
                  aria-label="Remove PDF"
                  className="shrink-0 rounded p-0.5 text-zinc-400 transition hover:bg-white/10 hover:text-white disabled:opacity-40"
                >
                  <X size={12} />
                </button>
              </span>
            </div>
          )}

          <textarea
            value={value}
            onChange={(e) => setValue(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                handleSendMessage();
              }
            }}
            placeholder="Message DANGOL AI..."
            rows={3}
            disabled={isSending}
            aria-label="Message DANGOL AI"
            className="max-h-48 min-h-[85px] w-full resize-y bg-transparent px-4 py-4 text-sm leading-6 text-zinc-100 outline-none placeholder:text-zinc-500 disabled:opacity-60 sm:px-5"
          />

          <div className="flex items-center justify-between border-t border-white/[0.06] px-3 py-3 sm:px-4">
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={handleAttachClick}
                disabled={isSending}
                title={attachTitle}
                aria-label={attachTitle}
                className="rounded-lg p-2 text-zinc-500 transition-colors hover:bg-white/[0.06] hover:text-zinc-200 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Paperclip size={17} />
              </button>

              <button
                type="button"
                onClick={toggleMic}
                disabled={isSending}
                title={listening ? "Stop recording" : "Start voice input"}
                aria-label={listening ? "Stop recording" : "Start voice input"}
                aria-pressed={listening}
                className={`rounded-lg p-2 transition-colors ${
                  listening
                    ? "bg-red-500/15 text-red-400 hover:bg-red-500/25"
                    : "text-zinc-500 hover:bg-white/[0.06] hover:text-zinc-200"
                } disabled:cursor-not-allowed disabled:opacity-40`}
              >
                {listening ? <Mic size={17} /> : <MicOff size={17} />}
              </button>

              {listening && (
                <span className="ml-1 flex items-center gap-1.5 text-[10px] text-red-400">
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-red-400" />
                  Listening
                </span>
              )}

              <span className="ml-2 hidden text-[11px] text-zinc-600 sm:block">
                Shift + Enter for a new line
              </span>
            </div>

            <button
              type="button"
              onClick={handleSendMessage}
              disabled={!canSend || isSending}
              aria-label="Send message"
              className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-500 text-white transition-colors hover:bg-indigo-400 disabled:cursor-not-allowed disabled:bg-zinc-700 disabled:text-zinc-500"
            >
              {isSending ? (
                <Loader2 size={17} className="animate-spin" />
              ) : (
                <Send size={17} />
              )}
            </button>
          </div>
        </div>

        {(sendError || attachError) && (
          <p role="alert" className="mt-2 text-center text-xs text-red-400">
            {sendError ?? attachError}
          </p>
        )}

        {isSending && attachments.length > 0 && (
          <p className="mt-2 text-center text-xs text-zinc-500">
            Analyzing image…
          </p>
        )}

        {isSending && pdfFile && (
          <p className="mt-2 text-center text-xs text-zinc-500">
            Reading PDF…
          </p>
        )}

        <p className="mt-3 text-center text-[10px] text-zinc-600 sm:text-[11px]">
          DANGOL AI can make mistakes. Check important information.
        </p>
      </div>
    </div>
  );
}

export default ChatInput;