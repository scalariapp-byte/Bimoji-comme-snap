package app.bimoji;

import android.content.ActivityNotFoundException;
import android.content.ClipData;
import android.content.ClipDescription;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.view.inputmethod.EditorInfo;
import android.view.inputmethod.InputConnection;
import android.view.inputmethod.InputContentInfo;

/**
 * Envoi d'un sticker dans l'app ouverte.
 * 1) Si le champ accepte les images (API "commit content", utilisée par Gboard) : insertion directe.
 * 2) Sinon : partage Android ciblé sur l'app en cours, puis sélecteur d'apps en dernier recours.
 */
public final class Sender {
    private Sender() {}

    public static boolean acceptsPng(EditorInfo info) {
        if (info == null || info.contentMimeTypes == null) return false;
        for (String m : info.contentMimeTypes)
            if (ClipDescription.compareMimeTypes("image/png", m)) return true;
        return false;
    }

    /** @return message à afficher, ou null si inséré directement */
    public static String send(Context c, Uri uri, EditorInfo info, InputConnection ic) {
        if (ic != null && acceptsPng(info)) {
            InputContentInfo ici = new InputContentInfo(uri, new ClipDescription("Bimoji", new String[]{"image/png"}), null);
            if (ic.commitContent(ici, InputConnection.INPUT_CONTENT_GRANT_READ_URI_PERMISSION, null)) return null;
        }
        Intent send = shareIntent(uri);
        if (info != null && info.packageName != null && !info.packageName.equals(c.getPackageName())) {
            send.setPackage(info.packageName);
            try { c.startActivity(send); return "Cette app n'accepte pas les images du clavier : envoi via le partage."; }
            catch (ActivityNotFoundException | SecurityException ignored) { send.setPackage(null); }
        }
        Intent chooser = Intent.createChooser(send, "Envoyer le Bimoji");
        chooser.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_GRANT_READ_URI_PERMISSION);
        c.startActivity(chooser);
        return "Choisis l'app où envoyer le Bimoji.";
    }

    public static Intent shareIntent(Uri uri) {
        Intent i = new Intent(Intent.ACTION_SEND);
        i.setType("image/png");
        i.putExtra(Intent.EXTRA_STREAM, uri);
        i.setClipData(ClipData.newRawUri("Bimoji", uri));
        i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
        return i;
    }
}
