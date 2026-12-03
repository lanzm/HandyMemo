import {
    type Preset,
    defineConfig,
    presetUno,
    presetAttributify,
    transformerDirectives,
    transformerVariantGroup,
    type SourceCodeTransformer,
} from "unocss";

import {
    presetApplet,
    presetRemRpx,
    transformerApplet,
    transformerAttributify,
} from "unocss-applet";

const isApplet = process.env?.UNI_PLATFORM?.startsWith("mp-") ?? false;

const presets: Preset[] = [];
const transformers: SourceCodeTransformer[] = [];

if (isApplet) {
    presets.push(presetApplet(), presetRemRpx());
    transformers.push(
        transformerApplet(),
        transformerAttributify({
            prefixedOnly: true,
            prefix: "ul",
        })
    );
} else {
    presets.push(
        presetUno(),
        presetAttributify({
            prefixedOnly: true,
            prefix: "ul",
        })
    );
    transformers.push(transformerDirectives(), transformerVariantGroup());
}

export default defineConfig({
    theme: {
        colors: {
            dark: "#1F1F1F",
            light: "#F7F7F7",
        },
    },
    presets: [...presets],
    transformers: [...transformers],
    shortcuts: [
        { "flex-center": "flex justify-center items-center" },
        { "flex-col-center": "flex justify-center items-center flex-col" },
        { "card-pill": "flex items-center gap-1.5 px-3 py-1.5 rounded-lg border transition-all" },
    ],
    rules: [
        [
            "p-safe",
            {
                padding:
                    "env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)",
            },
        ],
        ["pt-safe", { "padding-top": "env(safe-area-inset-top)" }],
        ["pb-safe", { "padding-bottom": "env(safe-area-inset-bottom)" }],
        ["mb-safe", { "margin-bottom": "env(safe-area-inset-bottom)" }],
    ],
});
