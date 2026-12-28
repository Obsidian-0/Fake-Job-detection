# Shared by the notebook and the FastAPI backend so training and inference use the same preprocessing
import re

import nltk
import numpy as np
from nltk.stem import WordNetLemmatizer
from sklearn.feature_extraction.text import ENGLISH_STOP_WORDS

nltk.download("wordnet", quiet=True)
nltk.download("omw-1.4", quiet=True)

_lemmatizer = WordNetLemmatizer()
_stop_words = set(ENGLISH_STOP_WORDS)


def clean_text(text):
    # identical to the cleaning used for training (section 2 of the notebook)
    text = str(text).lower().replace("$", " dollar ")
    text = re.sub(r"#url_\w+#", " urltoken ", text)
    text = re.sub(r"#email_\w+#", " emailtoken ", text)
    text = re.sub(r"#phone_\w+#", " phonetoken ", text)
    text = re.sub(r"https?://\S+|www\.\S+", " urltoken ", text)
    text = re.sub(r"<[^>]+>|&\w+;", " ", text)
    text = re.sub(r"[^a-z0-9\s]", " ", text)
    words = [_lemmatizer.lemmatize(w) for w in text.split() if w not in _stop_words]
    return " ".join(words)


def explain(pipe, row, top_n=8):
    # contribution of each term to the fraud score of ONE posting: scaled feature value * coefficient
    features = pipe.named_steps["features"]
    clf = pipe.named_steps["clf"]

    x = features.transform(row)
    x = x.toarray()[0] if hasattr(x, "toarray") else np.asarray(x)[0]
    contrib = x * clf.coef_[0]

    names = [n.split("__", 1)[1] for n in features.get_feature_names_out()]
    order = np.argsort(contrib)

    suspicious = [(names[i], round(float(contrib[i]), 3))
                  for i in order[::-1][:top_n] if contrib[i] > 0]
    reassuring = [(names[i], round(float(contrib[i]), 3))
                  for i in order[:top_n] if contrib[i] < 0]
    return {"suspicious": suspicious, "reassuring": reassuring}
