<script setup lang="ts">
import { onLaunch, onShow, onHide } from "@dcloudio/uni-app";

onLaunch(() => {
  console.log("HandyMemo Launch");
});
onShow(() => {
  console.log("HandyMemo Show");
});
onHide(() => {
  console.log("HandyMemo Hide");
});
</script>
<style>
@import "@/styles/theme.css";
</style>
