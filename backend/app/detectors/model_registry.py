"""Central thread-safe registry for pretrained PyTorch, Transformers, timm, and OpenCV models."""

from __future__ import annotations

import logging
import threading
from typing import Any

from app.config import (
    AUDIO_MODEL_ID,
    FACE_MODEL_ID,
    IMAGE_MODEL_ID,
    IMAGE_SWIN_MODEL_ID,
    OFFLINE_MODELS,
)

logger = logging.getLogger("verifyx.models")


class ModelRegistry:
    """Lazy/startup singleton registry managing real pretrained weights with honest fallback reporting."""

    def __init__(self) -> None:
        self._lock = threading.Lock()
        self.image_vit: dict[str, Any] = {
            "model_id": IMAGE_MODEL_ID,
            "description": "Vision Transformer (ViT-Small, CVPR 2025 Community Forensics) for AI-generated image detection",
            "loaded": False,
            "loading": False,
            "error": None,
            "model": None,
            "processor": None,
        }
        self.image_swin: dict[str, Any] = {
            "model_id": IMAGE_SWIN_MODEL_ID,
            "description": "Swin Transformer (SMOGY-Ai-images-detector) for diffusion/SDXL/DALL-E/Flux AI-generated image detection",
            "loaded": False,
            "loading": False,
            "error": None,
            "model": None,
            "processor": None,
            "ai_index": 0,
        }
        self.face_cnn: dict[str, Any] = {
            "model_id": FACE_MODEL_ID,
            "description": "EfficientNet-B4 CNN + OpenCV DNN ResNet-10 SSD face detector for face-swap & GAN face deepfakes (requires cropped face >= 40px)",
            "loaded": False,
            "loading": False,
            "error": None,
            "model": None,
            "face_net": None,
            "haar_cascade": None,
            "transform": None,
        }
        self.audio_wav2vec: dict[str, Any] = {
            "model_id": AUDIO_MODEL_ID,
            "description": "Wav2Vec2 sequence classifier for synthetic/deepfake speech detection (16 kHz)",
            "loaded": False,
            "loading": False,
            "error": None,
            "model": None,
            "processor": None,
            "fake_index": 0,
        }

    def load_image_vit(self) -> bool:
        with self._lock:
            if self.image_vit["loaded"]:
                return True
            self.image_vit["loading"] = True
            self.image_vit["error"] = None
            try:
                from transformers import ViTForImageClassification, ViTImageProcessor

                kwargs = {"local_files_only": OFFLINE_MODELS}
                processor = ViTImageProcessor.from_pretrained(IMAGE_MODEL_ID, **kwargs)
                model = ViTForImageClassification.from_pretrained(IMAGE_MODEL_ID, **kwargs)
                model.eval()
                self.image_vit["processor"] = processor
                self.image_vit["model"] = model
                self.image_vit["loaded"] = True
                logger.info("Loaded Image ViT model: %s", IMAGE_MODEL_ID)
                return True
            except Exception as exc:
                self.image_vit["error"] = str(exc)
                logger.warning("Could not load Image ViT model (%s): %s", IMAGE_MODEL_ID, exc)
                return False
            finally:
                self.image_vit["loading"] = False

    def load_image_swin(self) -> bool:
        with self._lock:
            if self.image_swin["loaded"]:
                return True
            self.image_swin["loading"] = True
            self.image_swin["error"] = None
            try:
                from transformers import AutoImageProcessor, AutoModelForImageClassification

                kwargs = {"local_files_only": OFFLINE_MODELS}
                processor = AutoImageProcessor.from_pretrained(IMAGE_SWIN_MODEL_ID, **kwargs)
                model = AutoModelForImageClassification.from_pretrained(IMAGE_SWIN_MODEL_ID, **kwargs)
                model.eval()

                ai_idx = 0
                id2label = getattr(model.config, "id2label", {}) or {}
                for k, v in id2label.items():
                    label_str = str(v).lower()
                    if any(tok in label_str for tok in ("artificial", "ai", "fake", "synth")):
                        ai_idx = int(k)
                        break

                self.image_swin["processor"] = processor
                self.image_swin["model"] = model
                self.image_swin["ai_index"] = ai_idx
                self.image_swin["loaded"] = True
                logger.info("Loaded Image Swin model: %s (ai_index=%d)", IMAGE_SWIN_MODEL_ID, ai_idx)
                return True
            except Exception as exc:
                self.image_swin["error"] = str(exc)
                logger.warning("Could not load Image Swin model (%s): %s", IMAGE_SWIN_MODEL_ID, exc)
                return False
            finally:
                self.image_swin["loading"] = False

    def load_face_cnn(self) -> bool:
        with self._lock:
            if self.face_cnn["loaded"]:
                return True
            self.face_cnn["loading"] = True
            self.face_cnn["error"] = None
            try:
                import cv2
                import timm
                from huggingface_hub import hf_hub_download
                from safetensors.torch import load_file
                from torchvision import transforms

                weights_path = hf_hub_download(
                    repo_id=FACE_MODEL_ID,
                    filename="model.safetensors",
                    local_files_only=OFFLINE_MODELS,
                )
                model = timm.create_model("efficientnet_b4", pretrained=False, num_classes=2)
                model.load_state_dict(load_file(weights_path))
                model.eval()

                face_net = None
                try:
                    proto_path = hf_hub_download(
                        repo_id=FACE_MODEL_ID,
                        filename="face_detector/deploy.prototxt",
                        local_files_only=OFFLINE_MODELS,
                    )
                    caffe_path = hf_hub_download(
                        repo_id=FACE_MODEL_ID,
                        filename="face_detector/res10_300x300_ssd_iter_140000.caffemodel",
                        local_files_only=OFFLINE_MODELS,
                    )
                    face_net = cv2.dnn.readNetFromCaffe(proto_path, caffe_path)
                except Exception as fexc:
                    logger.warning("OpenCV SSD Caffe face detector fallback to Haar: %s", fexc)

                haar_path = cv2.data.haarcascades + "haarcascade_frontalface_default.xml"
                haar_cascade = cv2.CascadeClassifier(haar_path)

                preprocess = transforms.Compose(
                    [
                        transforms.Resize((224, 224)),
                        transforms.ToTensor(),
                        transforms.Normalize([0.485, 0.456, 0.406], [0.229, 0.224, 0.225]),
                    ]
                )

                self.face_cnn["model"] = model
                self.face_cnn["face_net"] = face_net
                self.face_cnn["haar_cascade"] = haar_cascade
                self.face_cnn["transform"] = preprocess
                self.face_cnn["loaded"] = True
                logger.info("Loaded Face Deepfake CNN model: %s", FACE_MODEL_ID)
                return True
            except Exception as exc:
                self.face_cnn["error"] = str(exc)
                logger.warning("Could not load Face CNN model (%s): %s", FACE_MODEL_ID, exc)
                return False
            finally:
                self.face_cnn["loading"] = False

    def load_audio_wav2vec(self) -> bool:
        with self._lock:
            if self.audio_wav2vec["loaded"]:
                return True
            self.audio_wav2vec["loading"] = True
            self.audio_wav2vec["error"] = None
            try:
                from transformers import (
                    Wav2Vec2FeatureExtractor,
                    Wav2Vec2ForSequenceClassification,
                )

                kwargs = {"local_files_only": OFFLINE_MODELS}
                processor = Wav2Vec2FeatureExtractor.from_pretrained(AUDIO_MODEL_ID, **kwargs)
                model = Wav2Vec2ForSequenceClassification.from_pretrained(AUDIO_MODEL_ID, **kwargs)
                model.eval()

                fake_idx = 0
                id2label = getattr(model.config, "id2label", {}) or {}
                for k, v in id2label.items():
                    if "fake" in str(v).lower() or "spoof" in str(v).lower():
                        fake_idx = int(k)
                        break

                self.audio_wav2vec["processor"] = processor
                self.audio_wav2vec["model"] = model
                self.audio_wav2vec["fake_index"] = fake_idx
                self.audio_wav2vec["loaded"] = True
                logger.info("Loaded Audio Wav2Vec2 model: %s (fake_index=%d)", AUDIO_MODEL_ID, fake_idx)
                return True
            except Exception as exc:
                self.audio_wav2vec["error"] = str(exc)
                logger.warning("Could not load Audio Wav2Vec2 model (%s): %s", AUDIO_MODEL_ID, exc)
                return False
            finally:
                self.audio_wav2vec["loading"] = False

    def preload_all(self) -> None:
        """Attempt loading all pretrained models sequentially at startup or CLI warm-up."""
        self.load_image_vit()
        self.load_image_swin()
        self.load_face_cnn()
        self.load_audio_wav2vec()

    def status_summary(self) -> dict[str, Any]:
        return {
            "image_vit": {
                "model_id": self.image_vit["model_id"],
                "description": self.image_vit["description"],
                "loaded": self.image_vit["loaded"],
                "error": self.image_vit["error"],
            },
            "image_swin": {
                "model_id": self.image_swin["model_id"],
                "description": self.image_swin["description"],
                "loaded": self.image_swin["loaded"],
                "error": self.image_swin["error"],
            },
            "face_cnn": {
                "model_id": self.face_cnn["model_id"],
                "description": self.face_cnn["description"],
                "loaded": self.face_cnn["loaded"],
                "error": self.face_cnn["error"],
            },
            "audio_wav2vec": {
                "model_id": self.audio_wav2vec["model_id"],
                "description": self.audio_wav2vec["description"],
                "loaded": self.audio_wav2vec["loaded"],
                "error": self.audio_wav2vec["error"],
            },
        }


registry = ModelRegistry()
