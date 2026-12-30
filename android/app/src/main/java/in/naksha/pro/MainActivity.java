package in.naksha.pro;
import android.os.Bundle;
import android.app.Activity;
import android.content.Intent;
import androidx.activity.result.ActivityResult;
import com.getcapacitor.*;
import com.getcapacitor.annotation.*;
import java.io.OutputStream;
public class MainActivity extends BridgeActivity {
 public void onCreate(Bundle state){ registerPlugin(Export.class);super.onCreate(state);
 getOnBackPressedDispatcher().addCallback(this,new androidx.activity.OnBackPressedCallback(true){
  @Override public void handleOnBackPressed(){
   if(bridge==null){moveTaskToBack(true);return;}
   bridge.getWebView().evaluateJavascript("window.nakshaBack ? window.nakshaBack() : false",result->{
    if("false".equals(result))moveTaskToBack(true);
   });
  }
 });
 }
 @CapacitorPlugin(name="Export")
 public static class Export extends Plugin {
 @PluginMethod public void save(PluginCall call){
 Intent i=new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("application/octet-stream").putExtra(Intent.EXTRA_TITLE,call.getString("name"));
 startActivityForResult(call,i,"write");
 }
 @ActivityCallback private void write(PluginCall call,ActivityResult result){
 if(call==null)return;
 if(result.getResultCode()!=Activity.RESULT_OK){call.reject("Save cancelled");return;}
 try(OutputStream out=getContext().getContentResolver().openOutputStream(result.getData().getData(),"wt")){
 out.write(android.util.Base64.decode(call.getString("data"),0));out.flush();
 }catch(Exception e){call.reject("Save failed",e);return;}
 call.resolve();
 }
 }
}
