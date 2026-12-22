package com.odin.tvpanel;

/** An expected refusal: the HTTP status and the message key (Strings) the phone shows. */
final class HttpError extends Exception {
    final int code;
    final String key;

    HttpError(int code, String key) {
        super(key);
        this.code = code;
        this.key = key;
    }
}
