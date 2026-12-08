package com.tofik.store;

import android.Manifest;
import android.content.ActivityNotFoundException;
import android.content.ContentResolver;
import android.content.ContentValues;
import android.content.Intent;
import android.database.Cursor;
import android.net.Uri;
import android.os.Build;
import android.os.Environment;
import android.provider.MediaStore;
import android.provider.OpenableColumns;
import android.util.Base64;

import androidx.annotation.RequiresApi;
import androidx.core.content.FileProvider;

import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;

import java.io.File;
import java.io.FileOutputStream;
import java.io.OutputStream;
import java.util.Locale;

/**
 * Writes order receipts into the shared Downloads folder. Android WebViews
 * ignore the blob-anchor download jsPDF uses, so the web layer hands the PDF
 * over as base64 and only reports success once this plugin has written it.
 */
@CapacitorPlugin(
    name = "ReceiptFile",
    permissions = {
        @Permission(
            alias = "storage",
            strings = { Manifest.permission.WRITE_EXTERNAL_STORAGE }
        )
    }
)
public class ReceiptFilePlugin extends Plugin {

    private static final String MIME_PDF = "application/pdf";
    private static final String RECEIPT_FOLDER = "Tofik Store";

    @PluginMethod
    public void save(PluginCall call) {
        if (
            Build.VERSION.SDK_INT < Build.VERSION_CODES.Q &&
            getPermissionState("storage") != PermissionState.GRANTED
        ) {
            requestPermissionForAlias("storage", call, "storagePermissionCallback");
            return;
        }
        performSave(call);
    }

    @PermissionCallback
    private void storagePermissionCallback(PluginCall call) {
        if (getPermissionState("storage") != PermissionState.GRANTED) {
            call.reject("Storage permission is required to save the receipt.");
            return;
        }
        performSave(call);
    }

    private void performSave(PluginCall call) {
        String fileName = sanitizeFileName(call.getString("fileName"));
        String data = call.getString("data");
        String mimeType = call.getString("mimeType", MIME_PDF);
        if (data == null || data.isEmpty()) {
            call.reject("Missing receipt data.");
            return;
        }

        final byte[] bytes;
        try {
            bytes = Base64.decode(data, Base64.DEFAULT);
        } catch (IllegalArgumentException error) {
            call.reject("The receipt data is not valid base64.", error);
            return;
        }

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            saveToDownloads(call, fileName, mimeType, bytes);
        } else {
            saveToLegacyDownloads(call, fileName, bytes);
        }
    }

    @RequiresApi(Build.VERSION_CODES.Q)
    private void saveToDownloads(
        PluginCall call,
        String fileName,
        String mimeType,
        byte[] bytes
    ) {
        ContentResolver resolver = getContext().getContentResolver();
        ContentValues values = new ContentValues();
        values.put(MediaStore.MediaColumns.DISPLAY_NAME, fileName);
        values.put(MediaStore.MediaColumns.MIME_TYPE, mimeType);
        values.put(
            MediaStore.MediaColumns.RELATIVE_PATH,
            Environment.DIRECTORY_DOWNLOADS + "/" + RECEIPT_FOLDER
        );
        values.put(MediaStore.MediaColumns.IS_PENDING, 1);

        Uri uri = null;
        try {
            uri = resolver.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, values);
            if (uri == null) {
                throw new IllegalStateException(
                    "The Downloads collection rejected the file."
                );
            }
            try (OutputStream stream = resolver.openOutputStream(uri)) {
                if (stream == null) {
                    throw new IllegalStateException(
                        "Could not open the receipt file for writing."
                    );
                }
                stream.write(bytes);
                stream.flush();
            }
            ContentValues ready = new ContentValues();
            ready.put(MediaStore.MediaColumns.IS_PENDING, 0);
            resolver.update(uri, ready, null, null);
        } catch (Exception error) {
            if (uri != null) resolver.delete(uri, null, null);
            call.reject("Could not save the receipt: " + error.getMessage(), error);
            return;
        }

        String displayName = readDisplayName(resolver, uri, fileName);
        JSObject result = new JSObject();
        result.put("uri", uri.toString());
        result.put(
            "path",
            "Downloads/" + RECEIPT_FOLDER + "/" + displayName
        );
        call.resolve(result);
    }

    @SuppressWarnings("deprecation")
    private void saveToLegacyDownloads(
        PluginCall call,
        String fileName,
        byte[] bytes
    ) {
        File downloads = Environment.getExternalStoragePublicDirectory(
            Environment.DIRECTORY_DOWNLOADS
        );
        File folder = new File(downloads, RECEIPT_FOLDER);
        File file = new File(folder, fileName);
        try {
            if (!folder.exists() && !folder.mkdirs()) {
                throw new IllegalStateException(
                    "Could not create the receipt folder."
                );
            }
            try (FileOutputStream stream = new FileOutputStream(file)) {
                stream.write(bytes);
                stream.flush();
            }
        } catch (Exception error) {
            call.reject("Could not save the receipt: " + error.getMessage(), error);
            return;
        }

        Uri uri = FileProvider.getUriForFile(
            getContext(),
            getContext().getPackageName() + ".fileprovider",
            file
        );
        JSObject result = new JSObject();
        result.put("uri", uri.toString());
        result.put("path", "Downloads/" + RECEIPT_FOLDER + "/" + file.getName());
        call.resolve(result);
    }

    private static String readDisplayName(
        ContentResolver resolver,
        Uri uri,
        String fallback
    ) {
        try (
            Cursor cursor = resolver.query(
                uri,
                new String[] { OpenableColumns.DISPLAY_NAME },
                null,
                null,
                null
            )
        ) {
            if (cursor != null && cursor.moveToFirst()) {
                int index = cursor.getColumnIndex(OpenableColumns.DISPLAY_NAME);
                if (index >= 0) {
                    String name = cursor.getString(index);
                    if (name != null && !name.isEmpty()) return name;
                }
            }
        } catch (Exception ignored) {
            // Fall back to the name we requested.
        }
        return fallback;
    }

    private static String sanitizeFileName(String name) {
        String cleaned = name == null
            ? ""
            : name.replaceAll("[\\\\/:*?\"<>|\\p{Cntrl}]", "-").trim();
        if (cleaned.isEmpty()) cleaned = "receipt.pdf";
        if (!cleaned.toLowerCase(Locale.ROOT).endsWith(".pdf")) {
            cleaned += ".pdf";
        }
        return cleaned;
    }

    @PluginMethod
    public void open(PluginCall call) {
        String uriValue = call.getString("uri");
        if (uriValue == null || uriValue.isEmpty()) {
            call.reject("Missing receipt file URI.");
            return;
        }

        Intent intent = new Intent(Intent.ACTION_VIEW);
        intent.setDataAndType(
            Uri.parse(uriValue),
            call.getString("mimeType", MIME_PDF)
        );
        intent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);

        try {
            getActivity().startActivity(intent);
            call.resolve();
        } catch (ActivityNotFoundException error) {
            call.reject("No app on this device can open PDF files.", error);
        }
    }
}
