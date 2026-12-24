var me=Object.defineProperty;var a=(n,e,r)=>()=>{if(r)throw r[0];try{return n&&(e=n(n=0)),e}catch(t){throw r=[t],t}};var fe=(n,e)=>{for(var r in e)me(n,r,{get:e[r],enumerable:!0})};var $=a(()=>{});var u,E=a(()=>{u=class extends Error{cause;constructor(e,r){super(e),this.cause=r,this.name=this.constructor.name}}});var V=a(()=>{});var j=a(()=>{});var H=a(()=>{});var z=a(()=>{});var he,ge,v,we,Se,_e,be,xe,ye,Le,Ee,ve,De,Ce,Te,Ie,Ae,ke,rt,q=a(()=>{he=`#include <iostream>
#include <string>
int main() {
  std::string name;
  std::cout << "Enter your name: ";
  std::getline(std::cin, name);
  std::cout << "Hello, " << name << "! Welcome to WebAssembly!" << std::endl;
  return 0;
}
`,ge=`#pragma once

inline const char* greeting() {
  return "Welcome to multi-file mode!";
}
`,v=`data:image/svg+xml;utf8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="800" height="520" viewBox="0 0 800 520">
      <defs>
        <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#313244" />
          <stop offset="100%" stop-color="#181825" />
        </linearGradient>
      </defs>
      <rect width="800" height="520" fill="url(#g)"/>
      <circle cx="190" cy="150" r="72" fill="#89b4fa" opacity="0.75"/>
      <circle cx="610" cy="370" r="90" fill="#f38ba8" opacity="0.55"/>
      <text x="50%" y="45%" font-size="42" text-anchor="middle" fill="#cdd6f4" font-family="Inter, Segoe UI, Arial">GameGuild Workspace</text>
      <text x="50%" y="55%" font-size="22" text-anchor="middle" fill="#a6adc8" font-family="Inter, Segoe UI, Arial">Image tab preview</text>
    </svg>`)}`,we=`// SDL3 + Dear ImGui demo \u2014 compiled in the browser via Emscripten
// Click \u25B6 to build and render to the SDL Canvas tab.
// Uses SDL3 app-lifecycle callbacks \u2014 no emscripten main-loop call needed.
#define SDL_MAIN_USE_CALLBACKS
#include <SDL3/SDL.h>
#include <SDL3/SDL_main.h>
#include <imgui/imgui.h>
#include <imgui/imgui_impl_sdl3.h>
#include <imgui/imgui_impl_sdlrenderer3.h>
#include <math.h>

static SDL_Window   *window   = nullptr;
static SDL_Renderer *renderer = nullptr;
static float t      = 0.f;
static float speed  = 1.0f;
static float radius = 32.f;

static void draw_filled_circle(SDL_Renderer *r, float cx, float cy, float rad) {
    for (float dy = -rad; dy <= rad; dy += 1.f) {
        float dx = sqrtf(rad * rad - dy * dy);
        SDL_RenderLine(r, cx - dx, cy + dy, cx + dx, cy + dy);
    }
}

SDL_AppResult SDL_AppInit(void **appstate, int argc, char *argv[]) {
    SDL_Init(SDL_INIT_VIDEO);
    SDL_CreateWindowAndRenderer("SDL3 + ImGui Demo", 800, 600, 0, &window, &renderer);

    IMGUI_CHECKVERSION();
    ImGui::CreateContext();
    ImGui::StyleColorsDark();
    ImGui_ImplSDL3_InitForSDLRenderer(window, renderer);
    ImGui_ImplSDLRenderer3_Init(renderer);
    return SDL_APP_CONTINUE;
}

SDL_AppResult SDL_AppIterate(void *appstate) {
    // The browser IDE callback driver calls SDL_AppIterate directly without
    // calling SDL_AppEvent, so we must poll events here for ImGui to receive
    // mouse/keyboard input.  In SDL3's native callback loop SDL_AppEvent has
    // already consumed all queued events, so SDL_PollEvent returns immediately
    // and there is no double-processing.
    {
        SDL_Event ev;
        while (SDL_PollEvent(&ev)) {
            ImGui_ImplSDL3_ProcessEvent(&ev);
            if (ev.type == SDL_EVENT_QUIT) return SDL_APP_SUCCESS;
        }
    }

    t += 0.016f * speed;

    // ImGui new frame
    ImGui_ImplSDLRenderer3_NewFrame();
    ImGui_ImplSDL3_NewFrame();
    ImGui::NewFrame();

    float cx = 400.f + 300.f * sinf(t * 1.2f);
    float cy = 300.f + 200.f * cosf(t * 1.4f);

    // Controls window
    ImGui::SetNextWindowPos({10, 10}, ImGuiCond_Once);
    ImGui::SetNextWindowSize({220, 120}, ImGuiCond_Once);
    ImGui::Begin("Controls");
    ImGui::SliderFloat("Speed",  &speed,  0.1f, 3.0f);
    ImGui::SliderFloat("Radius", &radius, 8.f,  80.f);
    ImGui::Text("Ball  x=%.0f  y=%.0f", cx, cy);
    ImGui::Text("FPS   %.1f", ImGui::GetIO().Framerate);
    ImGui::End();

    // Scene
    SDL_SetRenderDrawColor(renderer, 17, 17, 27, 255);
    SDL_RenderClear(renderer);

    SDL_SetRenderDrawColor(renderer, 40, 40, 60, 255);
    for (float x = 0; x < 800; x += 40)
        SDL_RenderLine(renderer, x, 0, x, 600);
    for (float y = 0; y < 600; y += 40)
        SDL_RenderLine(renderer, 0, y, 800, y);

    SDL_SetRenderDrawColor(renderer, 137, 180, 250, 255);
    draw_filled_circle(renderer, cx, cy, radius);

    // ImGui render
    ImGui::Render();
    ImGui_ImplSDLRenderer3_RenderDrawData(ImGui::GetDrawData(), renderer);

    SDL_RenderPresent(renderer);
    return SDL_APP_CONTINUE;
}

SDL_AppResult SDL_AppEvent(void *appstate, SDL_Event *event) {
    ImGui_ImplSDL3_ProcessEvent(event);
    if (event->type == SDL_EVENT_QUIT) return SDL_APP_SUCCESS;
    return SDL_APP_CONTINUE;
}

void SDL_AppQuit(void *appstate, SDL_AppResult result) {
    ImGui_ImplSDLRenderer3_Shutdown();
    ImGui_ImplSDL3_Shutdown();
    ImGui::DestroyContext();
    SDL_DestroyRenderer(renderer);
    SDL_DestroyWindow(window);
    SDL_Quit();
}
`,Se=`// raylib interactive demo \u2014 compiled in the browser via Emscripten.
// Click \u25B6 to build and render to the canvas tab.
// Hold left mouse button to drag the ball. Scroll wheel to resize it.
#include <raylib.h>
#include <emscripten/emscripten.h>
#include <cmath>

static constexpr int W = 800;
static constexpr int H = 600;
static float t      = 0.f;
static float radius = 32.f;
static float cx     = W * 0.5f;
static float cy     = H * 0.5f;
static bool  held   = false;

static void update_draw_frame() {
    float dt = GetFrameTime();
    t += dt;

    // Scroll wheel resizes ball
    float wheel = GetMouseWheelMove();
    if (wheel != 0.f) {
        radius += wheel * 4.f;
        if (radius < 8.f)  radius = 8.f;
        if (radius > 80.f) radius = 80.f;
    }

    // Hold LMB to drag ball
    if (IsMouseButtonDown(MOUSE_BUTTON_LEFT)) {
        Vector2 mp = GetMousePosition();
        cx = mp.x;
        cy = mp.y;
        held = true;
    } else {
        held = false;
        cx = W * 0.5f + 300.f * std::sin(t * 1.2f);
        cy = H * 0.5f + 200.f * std::cos(t * 1.4f);
    }

    BeginDrawing();
    ClearBackground({ 17, 17, 27, 255 });

    for (int x = 0; x < W; x += 40) DrawLine(x, 0, x, H, { 40, 40, 60, 255 });
    for (int y = 0; y < H; y += 40) DrawLine(0, y, W, y, { 40, 40, 60, 255 });

    DrawCircleV({ cx, cy }, radius, { 137, 180, 250, 255 });
    DrawCircleLines((int)cx, (int)cy, radius + 5.f, { 205, 214, 244, 100 });

    // HUD
    DrawRectangle(0, 0, 255, 82, { 0, 0, 0, 140 });
    DrawText("raylib + Emscripten",   8,  6, 18, { 205, 214, 244, 255 });
    DrawText(TextFormat("FPS %d  r=%.0f", GetFPS(), radius), 8, 30, 16, { 166, 227, 161, 255 });
    DrawText("Hold LMB: drag ball",   8, 52, 15, { 148, 226, 213, 255 });
    DrawText("Scroll: resize ball",   8, 68, 15, { 148, 226, 213, 255 });

    EndDrawing();
}

int main() {
    InitWindow(W, H, "raylib demo");
    emscripten_set_main_loop(update_draw_frame, 0, 1);
    CloseWindow();
    return 0;
}
`,_e=`// Allegro 5 interactive demo \u2014 compiled in the browser via Emscripten.
// Click \u25B6 to build and render to the canvas tab.
// Hold left mouse button to drag the ball. Scroll wheel to resize it.
#include <allegro5/allegro.h>
#include <allegro5/allegro_primitives.h>
#include <allegro5/allegro_font.h>
#include <emscripten/emscripten.h>
#include <cmath>

static constexpr int W = 800;
static constexpr int H = 600;
static ALLEGRO_DISPLAY*     display  = nullptr;
static ALLEGRO_EVENT_QUEUE* queue    = nullptr;
static ALLEGRO_FONT*        font     = nullptr;
static float                t        = 0.f;
static float                cx       = W * 0.5f;
static float                cy       = H * 0.5f;
static float                radius   = 32.f;
static bool                 dragging = false;

static void update_draw_frame() {
    t += 1.f / 60.f;

    // Drain pending mouse events
    ALLEGRO_EVENT ev;
    while (al_get_next_event(queue, &ev)) {
        if (ev.type == ALLEGRO_EVENT_MOUSE_BUTTON_DOWN) {
            dragging = true;
            cx = (float)ev.mouse.x;
            cy = (float)ev.mouse.y;
        } else if (ev.type == ALLEGRO_EVENT_MOUSE_BUTTON_UP) {
            dragging = false;
        } else if (ev.type == ALLEGRO_EVENT_MOUSE_AXES) {
            if (dragging) {
                cx = (float)ev.mouse.x;
                cy = (float)ev.mouse.y;
            }
            if (ev.mouse.dz != 0) {
                radius += ev.mouse.dz * 4.f;
                if (radius < 8.f)  radius = 8.f;
                if (radius > 80.f) radius = 80.f;
            }
        }
    }

    if (!dragging) {
        cx = W * 0.5f + 300.f * std::sin(t * 1.2f);
        cy = H * 0.5f + 200.f * std::cos(t * 1.4f);
    }

    al_clear_to_color(al_map_rgb(17, 17, 27));

    for (int x = 0; x < W; x += 40)
        al_draw_line(x, 0, x, H, al_map_rgb(40, 40, 60), 1.f);
    for (int y = 0; y < H; y += 40)
        al_draw_line(0, y, W, y, al_map_rgb(40, 40, 60), 1.f);

    al_draw_filled_circle(cx, cy, radius, al_map_rgb(137, 180, 250));
    al_draw_circle(cx, cy, radius + 5.f, al_map_rgba(205, 214, 244, 100), 1.5f);

    // HUD background
    al_draw_filled_rectangle(0, 0, 230, 60, al_map_rgba(0, 0, 0, 140));
    if (font) {
        al_draw_text(font, al_map_rgb(205, 214, 244),  8,  8, ALLEGRO_ALIGN_LEFT, "Allegro 5 + Emscripten");
        al_draw_text(font, al_map_rgb(148, 226, 213),  8, 24, ALLEGRO_ALIGN_LEFT, "Hold LMB: drag ball");
        al_draw_text(font, al_map_rgb(148, 226, 213),  8, 40, ALLEGRO_ALIGN_LEFT, "Scroll: resize ball");
    }

    al_flip_display();
}

int main() {
    if (!al_init()) return 1;
    al_init_primitives_addon();
    al_init_font_addon();
    al_install_mouse();

    display = al_create_display(W, H);
    if (!display) return 1;
    al_set_window_title(display, "Allegro 5 demo");

    font = al_create_builtin_font();

    queue = al_create_event_queue();
    al_register_event_source(queue, al_get_mouse_event_source());

    emscripten_set_main_loop(update_draw_frame, 0, 1);
    return 0;
}
`,be=`// SDL3 + OpenGL ES 3 (WebGL2) demo \u2014 compiled in the browser via Emscripten.
// Click \u25B6 to build, then interact with the SDL Canvas tab.
//
// This demo teaches the core OpenGL pipeline step-by-step:
//   1. Create an OpenGL ES 3 context with SDL3
//   2. Write and compile vertex + fragment shaders (GLSL ES 3.00)
//   3. Upload geometry using a VAO and interleaved VBO
//   4. Upload uniforms each frame (rotation angle, colour tint)
//   5. Overlay live controls with Dear ImGui
#define SDL_MAIN_USE_CALLBACKS
#include <SDL3/SDL.h>
#include <SDL3/SDL_main.h>
#include <GLES3/gl3.h>
#include <imgui/imgui.h>
#include <imgui/imgui_impl_sdl3.h>
#include <imgui/imgui_impl_opengl3.h>
#include <math.h>

// \u2500\u2500\u2500 Shaders \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500
// GLSL ES 3.00 targets WebGL2 / OpenGL ES 3.0 (what Emscripten uses).

static const char* VERT_SRC = R"glsl(#version 300 es
layout(location = 0) in vec2 aPos;    // position in clip space (-1..1)
layout(location = 1) in vec3 aColor;  // per-vertex colour
uniform float uAngle;                  // rotation in radians (set each frame)
out vec3 vColor;
void main() {
    float c = cos(uAngle), s = sin(uAngle);
    // Rotate around origin with a 2-D rotation matrix:
    //   [ c  -s ] [ x ]
    //   [ s   c ] [ y ]
    gl_Position = vec4(c*aPos.x - s*aPos.y,
                       s*aPos.x + c*aPos.y, 0.0, 1.0);
    vColor = aColor;
})glsl";

static const char* FRAG_SRC = R"glsl(#version 300 es
precision mediump float;
in  vec3 vColor;
uniform vec3 uTint;   // colour multiplier \u2014 use the ImGui picker to change it
out vec4 fragColor;
void main() { fragColor = vec4(vColor * uTint, 1.0); })glsl";

// \u2500\u2500\u2500 App state \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500
static SDL_Window*   window    = nullptr;
static SDL_GLContext glctx     = nullptr;
static GLuint        vao = 0, vbo = 0, prog = 0;
static GLint         uAngleLoc = -1, uTintLoc = -1;
static float         angle     = 0.f;
static float         speed     = 1.0f;
static float         tint[]    = {1.f, 1.f, 1.f};

static GLuint compileShader(GLenum type, const char* src) {
    GLuint s = glCreateShader(type);
    glShaderSource(s, 1, &src, nullptr);
    glCompileShader(s);
    return s;
}

SDL_AppResult SDL_AppInit(void** appstate, int argc, char* argv[]) {
    SDL_Init(SDL_INIT_VIDEO);
    SDL_GL_SetAttribute(SDL_GL_CONTEXT_PROFILE_MASK, SDL_GL_CONTEXT_PROFILE_ES);
    SDL_GL_SetAttribute(SDL_GL_CONTEXT_MAJOR_VERSION, 3);
    SDL_GL_SetAttribute(SDL_GL_CONTEXT_MINOR_VERSION, 0);
    window = SDL_CreateWindow("SDL3 + OpenGL ES 3", 800, 600, SDL_WINDOW_OPENGL | SDL_WINDOW_RESIZABLE);
    glctx  = SDL_GL_CreateContext(window);
    SDL_GL_MakeCurrent(window, glctx);

    // Step 2 \u2013 compile shaders and link the program
    GLuint vs = compileShader(GL_VERTEX_SHADER,   VERT_SRC);
    GLuint fs = compileShader(GL_FRAGMENT_SHADER, FRAG_SRC);
    prog = glCreateProgram();
    glAttachShader(prog, vs); glAttachShader(prog, fs);
    glLinkProgram(prog);
    glDeleteShader(vs); glDeleteShader(fs);   // safe to delete after linking

    uAngleLoc = glGetUniformLocation(prog, "uAngle");
    uTintLoc  = glGetUniformLocation(prog, "uTint");

    // Step 3 \u2013 upload triangle geometry
    // Each vertex has 5 floats: position (xy) then colour (rgb), interleaved in one VBO.
    float verts[] = {
    //   x       y     r      g      b
         0.0f,  0.6f, 1.00f, 0.35f, 0.35f,   // top       \u2014 red
        -0.55f,-0.4f, 0.35f, 1.00f, 0.35f,   // bot-left  \u2014 green
         0.55f,-0.4f, 0.35f, 0.35f, 1.00f,   // bot-right \u2014 blue
    };
    glGenVertexArrays(1, &vao);
    glBindVertexArray(vao);
    glGenBuffers(1, &vbo);
    glBindBuffer(GL_ARRAY_BUFFER, vbo);
    glBufferData(GL_ARRAY_BUFFER, sizeof(verts), verts, GL_STATIC_DRAW);
    // attribute 0 = position (2 floats, stride = 5 floats, offset = 0)
    glVertexAttribPointer(0, 2, GL_FLOAT, GL_FALSE, 5*sizeof(float), (void*)0);
    glEnableVertexAttribArray(0);
    // attribute 1 = colour  (3 floats, stride = 5 floats, offset = 2 floats)
    glVertexAttribPointer(1, 3, GL_FLOAT, GL_FALSE, 5*sizeof(float),
                          (void*)(2*sizeof(float)));
    glEnableVertexAttribArray(1);
    glBindVertexArray(0);

    // Step 4 \u2013 initialise Dear ImGui with the OpenGL3 backend
    ImGui::CreateContext();
    ImGui::StyleColorsDark();
    ImGui_ImplSDL3_InitForOpenGL(window, glctx);
    ImGui_ImplOpenGL3_Init("#version 300 es");
    return SDL_APP_CONTINUE;
}

SDL_AppResult SDL_AppIterate(void* appstate) {
    // Re-assert the GL context each frame; on Emscripten the browser may
    // unbind the WebGL context between requestAnimationFrame callbacks.
    SDL_GL_MakeCurrent(window, glctx);

    // The IDE callback driver calls SDL_AppIterate each frame directly,
    // without going through SDL_AppEvent \u2014 so we poll here for ImGui input.
    {
        SDL_Event ev;
        while (SDL_PollEvent(&ev)) {
            ImGui_ImplSDL3_ProcessEvent(&ev);
            if (ev.type == SDL_EVENT_QUIT) return SDL_APP_SUCCESS;
        }
    }

    angle += 0.016f * speed;

    // Build the ImGui controls window
    ImGui_ImplOpenGL3_NewFrame();
    ImGui_ImplSDL3_NewFrame();
    ImGui::NewFrame();

    ImGui::SetNextWindowPos({10, 10}, ImGuiCond_Once);
    ImGui::SetNextWindowSize({250, 150}, ImGuiCond_Once);
    ImGui::Begin("OpenGL Controls");
    ImGui::SliderFloat("Speed", &speed, 0.0f, 5.0f);
    ImGui::ColorEdit3("Tint",  tint);
    ImGui::Separator();
    ImGui::Text("angle  %.2f rad", angle);
    ImGui::Text("FPS    %.1f", ImGui::GetIO().Framerate);
    ImGui::End();

    // GL render pass
    glViewport(0, 0, 800, 600);
    glClearColor(0.07f, 0.07f, 0.11f, 1.0f);
    glClear(GL_COLOR_BUFFER_BIT);

    glUseProgram(prog);
    glUniform1f(uAngleLoc, angle);
    glUniform3f(uTintLoc, tint[0], tint[1], tint[2]);
    glBindVertexArray(vao);
    glDrawArrays(GL_TRIANGLES, 0, 3);   // 3 vertices = 1 triangle
    glBindVertexArray(0);

    ImGui::Render();
    ImGui_ImplOpenGL3_RenderDrawData(ImGui::GetDrawData());

    SDL_GL_SwapWindow(window);   // no-op in Emscripten; browser handles the swap
    return SDL_APP_CONTINUE;
}

SDL_AppResult SDL_AppEvent(void* appstate, SDL_Event* event) {
    ImGui_ImplSDL3_ProcessEvent(event);
    if (event->type == SDL_EVENT_QUIT) return SDL_APP_SUCCESS;
    return SDL_APP_CONTINUE;
}

void SDL_AppQuit(void* appstate, SDL_AppResult result) {
    ImGui_ImplOpenGL3_Shutdown();
    ImGui_ImplSDL3_Shutdown();
    ImGui::DestroyContext();
    glDeleteBuffers(1, &vbo);
    glDeleteVertexArrays(1, &vao);
    glDeleteProgram(prog);
    SDL_GL_DestroyContext(glctx);
    SDL_DestroyWindow(window);
    SDL_Quit();
}
`,xe={id:"cpp-sdl3",label:"C++ SDL3 \u2014 Bouncing Ball",description:"SDL3 graphics demo compiled in the browser with Emscripten",version:1,compile:{tool:"clang",args:[],cwd:"/home/user",output:"/home/user/main.wasm",canvasPreset:"sdl",sourceDetect:{extensions:[".cpp",".c"],entryPoint:"/user/sdl-main.cpp"}},run:{type:"canvas"},features:{canvas:!0,terminalInput:!1,showTestButton:!1},layout:{activeFile:"/user/sdl-main.cpp",openTabs:[{path:"/user/sdl-main.cpp",group:"main"},{path:"/user/canvas",group:"right"}],expandedDirs:["/user"]},files:{"/user/sdl-main.cpp":{encoding:"text",content:we},"/user/workspace-preview.svg":{encoding:"text",content:v}}},ye={id:"cpp-raylib",label:"C++ raylib \u2014 Bouncing Ball",description:"raylib graphics demo compiled in the browser with Emscripten",version:2,compile:{tool:"clang",args:[],cwd:"/home/user",output:"/home/user/main.wasm",canvasPreset:"raylib",sourceDetect:{extensions:[".cpp",".c"],entryPoint:"/user/raylib-main.cpp"}},run:{type:"canvas"},features:{canvas:!0,terminalInput:!1,showTestButton:!1},layout:{activeFile:"/user/raylib-main.cpp",openTabs:[{path:"/user/raylib-main.cpp",group:"main"},{path:"/user/canvas",group:"right"}],expandedDirs:["/user"]},files:{"/user/raylib-main.cpp":{encoding:"text",content:Se},"/user/workspace-preview.svg":{encoding:"text",content:v}}},Le={id:"cpp-allegro",label:"C++ Allegro 5 \u2014 Bouncing Ball",description:"Allegro 5 graphics demo compiled in the browser with Emscripten",version:1,compile:{tool:"clang",args:[],cwd:"/home/user",output:"/home/user/main.wasm",canvasPreset:"allegro",sourceDetect:{extensions:[".cpp",".c"],entryPoint:"/user/allegro-main.cpp"}},run:{type:"canvas"},features:{canvas:!0,terminalInput:!1,showTestButton:!1},layout:{activeFile:"/user/allegro-main.cpp",openTabs:[{path:"/user/allegro-main.cpp",group:"main"},{path:"/user/canvas",group:"right"}],expandedDirs:["/user"]},files:{"/user/allegro-main.cpp":{encoding:"text",content:_e},"/user/workspace-preview.svg":{encoding:"text",content:v}}},Ee={id:"cpp-sdl3-opengl",label:"C++ SDL3 \u2014 OpenGL ES 3.0",description:"SDL3 + raw OpenGL ES 3 (WebGL2) with Dear ImGui \u2014 learn the graphics pipeline",version:1,compile:{tool:"clang",args:[],cwd:"/home/user",output:"/home/user/main.wasm",canvasPreset:"sdl",sourceDetect:{extensions:[".cpp",".c"],entryPoint:"/user/sdl-opengl.cpp"}},run:{type:"canvas"},features:{canvas:!0,terminalInput:!1,showTestButton:!1},layout:{activeFile:"/user/sdl-opengl.cpp",openTabs:[{path:"/user/sdl-opengl.cpp",group:"main"},{path:"/user/canvas",group:"right"}],expandedDirs:["/user"]},files:{"/user/sdl-opengl.cpp":{encoding:"text",content:be},"/user/workspace-preview.svg":{encoding:"text",content:v}}},ve={id:"cpp-terminal",label:"C++ Terminal",description:"Standard C++ program with stdin/stdout in the terminal",version:1,compile:{tool:"clang",args:[],cwd:"/home/user",output:"/home/user/main.wasm",sourceDetect:{extensions:[".cpp",".c"],entryPoint:"/user/main.cpp"}},run:{type:"wasi-terminal",tool:"wasi-run",args:["wasi-run","/home/user/main.wasm"]},features:{canvas:!1,terminalInput:!0,showTestButton:!1},layout:{activeFile:"/user/main.cpp",openTabs:[{path:"/user/main.cpp",group:"main"},{path:"/user/greetings.h",group:"main"}],expandedDirs:["/user"]},files:{"/user/main.cpp":{encoding:"text",content:he},"/user/greetings.h":{encoding:"text",content:ge}}},De=`cmake_minimum_required(VERSION 3.20)
project(hello LANGUAGES CXX)
set(CMAKE_CXX_STANDARD 17)
add_executable(hello main.cpp)
`,Ce=`#include <iostream>

int main() {
  std::cout << "Hello from CMake + Ninja + Emscripten!" << std::endl;
  return 0;
}
`,Te={id:"cmake",label:"CMake Project",description:"Multi-step build: cmake configure \u2192 ninja \u2192 run",version:1,compile:{tool:"cmake",args:["cmake","-B","/home/user/build","-G","Ninja","-S","/home/user"],cwd:"/home/user",output:"/home/user/build/hello",sourceDetect:{extensions:[".cpp",".c"],entryPoint:"/user/main.cpp"}},run:{type:"cmake-build",tool:"wasi-run",args:["wasi-run","/home/user/build/hello"]},features:{canvas:!1,terminalInput:!0,showTestButton:!1},layout:{activeFile:"/user/main.cpp",openTabs:[{path:"/user/main.cpp",group:"main"},{path:"/user/CMakeLists.txt",group:"main"}],expandedDirs:["/user"]},files:{"/user/main.cpp":{encoding:"text",content:Ce},"/user/CMakeLists.txt":{encoding:"text",content:De}}},Ie=`# Python 3 \u2014 runs directly in the browser via WebAssembly
name = input("What is your name? ")
print(f"Hello, {name}! Welcome to Python in the browser.")

for i in range(5):
    print(f"  {i+1}. Python + WebAssembly = \u2764\uFE0F")
`,Ae={id:"python",label:"Python Script",description:"Run Python 3 directly in the browser terminal",version:1,compile:{tool:"python3",args:["python3","{sourceFile}"],cwd:"/home/user",output:"",sourceDetect:{extensions:[".py"],entryPoint:"/user/main.py"}},run:{type:"python-script",tool:"python3",args:["python3","{sourceFile}"]},features:{canvas:!1,terminalInput:!0,showTestButton:!1},layout:{activeFile:"/user/main.py",openTabs:[{path:"/user/main.py",group:"main"}],expandedDirs:["/user"]},files:{"/user/main.py":{encoding:"text",content:Ie}}},ke={"cpp-sdl3":xe,"cpp-sdl3-opengl":Ee,"cpp-raylib":ye,"cpp-allegro":Le,"cpp-terminal":ve,cmake:Te,python:Ae},rt=Object.keys(ke)});var X=a(()=>{});var Y=a(()=>{});var D,R,C,G=a(()=>{E();D=class extends u{constructor(e){super(e),this.name="BootError"}},R=class extends u{constructor(e="Worker boot cancelled before completion"){super(e),this.name="BootCancelledError"}},C=class{state="idle";resolveFn=null;rejectFn=null;settled=null;get currentState(){return this.state}start(){if(this.state!=="idle")throw new D(`BootHandshake.start() invalid in state '${this.state}'.`);return this.state="booting",this.settled=new Promise((e,r)=>{this.resolveFn=e,this.rejectFn=r}),this.settled}succeed(){this.state==="booting"&&(this.state="booted",this.resolveFn?.(),this.clearCallbacks())}fail(e){if(this.state!=="booting")return;this.state="failed";let r=e instanceof Error?e:new D(e);this.rejectFn?.(r),this.clearCallbacks()}cancel(e){this.state==="booting"&&(this.state="cancelled",this.rejectFn?.(e??new R),this.clearCallbacks())}get isBooted(){return this.state==="booted"}get isSettled(){return this.state==="booted"||this.state==="failed"||this.state==="cancelled"}clearCallbacks(){this.resolveFn=null,this.rejectFn=null}}});var K=a(()=>{});var Q=a(()=>{});var p,T,O=a(()=>{E();p=class extends u{constructor(e="RequestCorrelator disposed before response arrived"){super(e),this.name="CorrelatorDisposedError"}},T=class{nextId;pending=new Map;disposed=!1;constructor(e={}){this.nextId=e.startId??1}get pendingCount(){return this.pending.size}allocate(e){if(this.disposed)throw new p("Cannot allocate request: RequestCorrelator already disposed.");let r=this.nextId++,t=new Promise((o,i)=>{this.pending.set(r,{resolve:o,reject:i,label:e})});return{id:r,promise:t}}complete(e,r){let t=this.pending.get(e);return t?(this.pending.delete(e),t.resolve(r),!0):!1}fail(e,r){let t=this.pending.get(e);return t?(this.pending.delete(e),t.reject(r),!0):!1}dispose(e){if(this.disposed)return;this.disposed=!0;let r=e??new p;for(let[,t]of this.pending)t.reject(r);this.pending.clear()}get isDisposed(){return this.disposed}}});function B(n){return{postMessage(e,r){n.postMessage(e,r??[])},onMessage(e){let r=t=>e(t.data);return n.addEventListener("message",r),()=>n.removeEventListener("message",r)},terminate:n.terminate?()=>n.terminate():void 0}}var h,I=a(()=>{O();h=class{transport;correlator;unsubscribe;opts;disposed=!1;constructor(e,r){this.transport=e,this.opts=r,this.correlator=new T({startId:r.startId}),this.unsubscribe=e.onMessage(t=>{let o=t,i=r.responseId(o);i!==void 0?this.correlator.complete(i,o):r.onNotification?.(o)})}get inFlightCount(){return this.correlator.pendingCount}get isDisposed(){return this.disposed}async request(e,r,t){if(this.disposed)throw new p("Cannot issue request: RpcChannel already disposed.");let{id:o,promise:i}=this.correlator.allocate(t);return this.transport.postMessage(e(o),r),i}notify(e,r){if(this.disposed)throw new p("Cannot notify: RpcChannel already disposed.");this.transport.postMessage(e,r)}reportTransportError(e){this.opts.onTransportError&&this.opts.onTransportError(e)}async dispose(e){this.disposed||(this.disposed=!0,this.unsubscribe(),this.correlator.dispose(e),this.transport.terminate&&await this.transport.terminate())}}});var J=a(()=>{});function Re(n){switch(n.type){case"runResult":case"getFileResult":case"writeFileResult":case"listDirResult":case"resetVfsResult":return n.id;default:return}}var g,F=a(()=>{G();I();g=class{rpc;bootHandshake=new C;opts;runCallbacks=new Map;constructor(e,r={}){this.opts=r,this.rpc=new h(e,{responseId:Re,onNotification:t=>this.handleNotification(t),onTransportError:r.onTransportError})}get isDisposed(){return this.rpc.isDisposed}boot(e,r){let t=this.bootHandshake.start();return this.rpc.notify({type:"boot",manifestUrl:e,origin:r?.origin??"",toolVersions:r?.toolVersions}),t}async run(e,r,t={}){let o=-1,i=this.rpc.request(s=>(o=s,(t.onStdout!==void 0||t.onStderr!==void 0||t.onStdinRequest!==void 0)&&this.runCallbacks.set(s,{onStdout:t.onStdout,onStderr:t.onStderr,onStdinRequest:t.onStdinRequest}),{type:"run",id:s,tool:e,argv:r,options:{env:t.env,cwd:t.cwd,wantStdin:t.wantStdin??!1,hints:t.hints}}),void 0,`run(${e})`);try{let s=await i;return{exitCode:s.exitCode,stdout:s.stdout,stderr:s.stderr,durationMs:0,timedOut:!1}}finally{o!==-1&&this.runCallbacks.delete(o)}}async getFile(e){return(await this.rpc.request(t=>({type:"getFile",id:t,path:e}),void 0,`getFile(${e})`)).data??null}async writeFile(e,r){let t=new Uint8Array(r),o=await this.rpc.request(i=>({type:"writeFile",id:i,path:e,data:t}),[t.buffer],`writeFile(${e})`);if(!o.ok)throw new Error(o.error??"writeFile failed")}async listDir(e){return(await this.rpc.request(t=>({type:"listDir",id:t,path:e}),void 0,`listDir(${e})`)).entries}async resetVfs(){let e=await this.rpc.request(r=>({type:"resetVfs",id:r}),void 0,"resetVfs()");if(!e.ok)throw new Error(e.error??"resetVfs failed")}sendStdinByte(e,r){this.rpc.notify({type:"stdin",id:e,byte:r})}async dispose(e){this.bootHandshake.currentState==="booting"&&this.bootHandshake.cancel(e),await this.rpc.dispose(e)}handleNotification(e){switch(e.type){case"booted":this.bootHandshake.succeed();break;case"bootError":this.bootHandshake.fail(e.error);break;case"stdout":{this.runCallbacks.get(e.id)?.onStdout?.(e.text),this.opts.onStdout?.(e.id,e.text);break}case"stderr":{this.runCallbacks.get(e.id)?.onStderr?.(e.text),this.opts.onStderr?.(e.id,e.text);break}case"stdinRequest":{let r=this.runCallbacks.get(e.id);r?.onStdinRequest?r.onStdinRequest(e.controlBuffer,e.dataBuffer):this.opts.onStdinRequest?.(e.id,e.controlBuffer,e.dataBuffer);break}case"shellStdinRequest":this.opts.onShellStdinRequest?.(e.controlBuffer,e.dataBuffer);break;case"shellOutput":this.opts.onShellOutput?.(e.text);break;case"shellWrite":this.opts.onShellWrite?.(e.text);break;case"shellClear":this.opts.onShellClear?.();break;case"shellSetEcho":this.opts.onShellSetEcho?.(e.enabled);break;case"shellExclusiveStdin":this.opts.onShellExclusiveStdin?.(e.enter);break;case"shellReadByte":this.opts.onShellReadByte?.();break;case"log":{this.opts.onLog&&this.opts.onLog(e.level,e.args);break}default:break}}}});var Z=a(()=>{Y();G();K();Q();O();I();J();F()});var ee=a(()=>{});var w,te=a(()=>{w=class{supportsSynchronousExclusiveStdin=!1;onStdout;onStderr;constructor(e={}){this.onStdout=e.onStdout??(()=>{}),this.onStderr=e.onStderr??(()=>{})}readByte(){return null}write(e){this.onStdout(e)}writeLine(e){this.onStdout(e+`
`)}writeError(e){this.onStderr(e+`
`)}clear(){}setStdinEcho(e){}enterExclusiveStdin(){}exitExclusiveStdin(){}readByteExclusive(){return null}}});var re=a(()=>{});var ne=a(()=>{});var oe=a(()=>{});var ie=a(()=>{ne();oe()});var se=a(()=>{});var ae=a(()=>{});var le=a(()=>{});var M=a(()=>{$();E();V();j();H();z();q();X();Z();ee();re();ie();se();ae();le();I();F();te()});var ce={};fe(ce,{WorkerClient:()=>_});var _,U=a(()=>{M();_=class{orch;io;shellStdinChannel=null;activeStdinChannels=new Set;constructor(e,r){this.io=r,this.orch=new g(B(e),{onShellOutput:t=>r.writeLine(t),onShellWrite:t=>r.write(t),onShellClear:()=>r.clear(),onShellSetEcho:t=>r.setStdinEcho?.(t),onShellExclusiveStdin:t=>{t||(this.shellStdinChannel&&(this.closeSharedChannel(this.shellStdinChannel),this.activeStdinChannels.delete(this.shellStdinChannel),this.shellStdinChannel=null),r.setStdinEcho?.(!1),r.exitExclusiveStdin?.())},onShellReadByte:()=>this.readAndSendByte(),onShellStdinRequest:(t,o)=>this.feedShellStdin(t,o),onLog:(t,o)=>{},onTransportError:t=>{}})}boot(e,r){return this.orch.boot(e,{origin:self.location.origin,toolVersions:r})}async run(e,r,t={}){return await this.orch.run(e,r,{env:t.env,cwd:t.cwd,onStdout:t.onStdout,onStderr:t.onStderr,wantStdin:!!t.stdin,onStdinRequest:t.stdin?(o,i)=>this.feedStdin(o,i,t.stdin):void 0,hints:t.hints})}async getFile(e){return this.orch.getFile(e)}async writeFile(e,r){return this.orch.writeFile(e,r)}async listDir(e){return this.orch.listDir(e)}async resetVfs(){return this.orch.resetVfs()}terminate(){for(let e of this.activeStdinChannels)this.closeSharedChannel(e);this.activeStdinChannels.clear(),this.shellStdinChannel=null,this.io.setStdinEcho?.(!1),this.io.exitExclusiveStdin?.(),this.orch.dispose()}async feedStdin(e,r,t){let o={control:new Int32Array(e),data:new Uint8Array(r)};this.activeStdinChannels.add(o),this.io.enterExclusiveStdin?.(),this.io.setStdinEcho?.(!0),(async()=>{for(;this.activeStdinChannels.has(o);){let s=t(),c;if(s!==null&&typeof s=="object"&&"then"in s?c=await s:c=s,c===null||c===-1||!this.activeStdinChannels.has(o)||!await this.writeByteToSharedChannel(o,c))break}this.io.setStdinEcho?.(!1),this.io.exitExclusiveStdin?.(),this.closeSharedChannel(o),this.activeStdinChannels.delete(o)})()}async feedShellStdin(e,r){let t={control:new Int32Array(e),data:new Uint8Array(r)};this.shellStdinChannel=t,this.activeStdinChannels.add(t),this.io.enterExclusiveStdin?.(),this.io.setStdinEcho?.(!0);let o="",i=0,s=[],c=async()=>{for(;this.shellStdinChannel===t;){if(s.length>0)return s.shift();let d=this.io.readByteExclusive?.()??this.io.readByte(),l;if(d!==null&&typeof d=="object"&&"then"in d?l=await d:l=d,l===null||l===-1){if(this.shellStdinChannel!==t)return null;continue}if(l===127||l===8){i>0&&(o=o.slice(0,i-1)+o.slice(i),i--);continue}if(l===13||l===10){for(let f=0;f<o.length;f++)s.push(o.charCodeAt(f));return s.push(10),o="",i=0,s.shift()}if(l>=32){let f=String.fromCharCode(l);o=o.slice(0,i)+f+o.slice(i),i++}}return null};(async()=>{for(;this.shellStdinChannel===t;){let d=await c();if(d===null||!await this.writeByteToSharedChannel(t,d))break}this.shellStdinChannel===t&&(this.io.setStdinEcho?.(!1),this.io.exitExclusiveStdin?.(),this.closeSharedChannel(t),this.activeStdinChannels.delete(t),this.shellStdinChannel=null)})()}async writeByteToSharedChannel(e,r){let s=e.data.length;for(;;){if(Atomics.load(e.control,2)===1)return!1;let c=Atomics.load(e.control,0),m=Atomics.load(e.control,1),d=(m+1)%s;if(d!==c)return e.data[m]=r&255,Atomics.store(e.control,1,d),Atomics.notify(e.control,1,1),!0;await new Promise(l=>setTimeout(l,1))}}closeSharedChannel(e){Atomics.store(e.control,2,1),Atomics.notify(e.control,1,1)}async readAndSendByte(){let e=this.io.readByte(),r;e!==null&&typeof e=="object"&&"then"in e?r=await e:r=e,r!==null&&this.orch.sendStdinByte(0,r)}}});M();var S=class{constructor(){throw new Error("terminal view is not included")}};async function N(n,e){let r="[Emception:Boot]",t=performance.now(),o=L=>`${(performance.now()-L).toFixed(1)}ms`,i=typeof e.writeln=="function",s=new S(e),c=new Worker(new URL("./worker-entry.js",import.meta.url),{type:"module",name:"emception-toolchain"}),{WorkerClient:m}=await Promise.resolve().then(()=>(U(),ce)),d=new m(c,s),l=new URL(n,self.location.href).href;return await d.boot(l),s.terminal.onData(L=>{if(!s.isExclusiveStdin)for(let P=0;P<L.length;P++)c.postMessage({type:"stdin",id:0,byte:L.charCodeAt(P)})}),{client:d,tty:s}}var b=["-cc1","-triple","wasm32-unknown-emscripten","-emit-obj","-O1","-disable-free","-clear-ast-before-backend","-disable-llvm-verifier","-discard-value-names","-mrelocation-model","static","-mframe-pointer=none","-ffp-contract=on","-fno-rounding-math","-mconstructor-aliases","-target-cpu","generic","-fvisibility=hidden"],x=["-fdeprecated-macro","-ferror-limit","19","-fgnuc-version=4.2.1"],Ne=["-resource-dir","/usr/lib/clang/23","-internal-isystem","/usr/lib/clang/23/include","-internal-isystem","/usr/include"],A=["-internal-isystem","/usr/include/c++/v1","-internal-isystem","/usr/include/compat","-internal-isystem","/usr/lib/clang/23/include","-resource-dir","/usr/lib/clang/23","-internal-isystem","/usr/include"],k=["-fcxx-exceptions","-fexceptions"],de=["-L/usr/lib/emscripten/cache-lib/wasm32-emscripten","--entry=main","--import-undefined","--allow-undefined","--export-table","--table-base=1","--export=__wasm_call_ctors","-lc","-ldlmalloc","-lcompiler_rt"],We=["-lc++-noexcept","-lc++abi-noexcept","-lsockets"],$e=["-lsockets"],W=["-L/usr/lib/emscripten/cache/sysroot/lib/wasm32-emscripten","-L/usr/lib/emscripten/src/lib","/usr/lib/emscripten/cache/sysroot/lib/wasm32-emscripten/crt1.o","--no-entry","--import-undefined","--allow-undefined","--export-table","--table-base=1","-lGL-getprocaddr","-lal","-lstubs","-lc","-ldlmalloc","-lcompiler_rt","-lc++-noexcept","-lc++abi-noexcept","-lsockets"],Ve=[...W,"/usr/lib/libimgui.a","/usr/lib/emscripten/cache/sysroot/lib/wasm32-emscripten/libSDL3.a","--export-if-defined=SDL_AppInit","--export-if-defined=SDL_AppIterate","--export-if-defined=SDL_AppEvent","--export-if-defined=SDL_AppQuit","-z","stack-size=65536","-lhtml5"],je=["-internal-isystem","/usr/include/fakesdl","-internal-isystem","/usr/include/SDL3","-internal-isystem","/usr/include/imgui"],He=["-internal-isystem","/usr/include/raylib"],ze=["-internal-isystem","/usr/include/allegro5"],qe=[...W,"/usr/lib/libraylib.a","--export=main","--export=malloc","--export=free","--export=__wasm_call_ctors","-z","stack-size=2097152"],Xe=[...W,"/usr/lib/liballegro_main.a","/usr/lib/liballegro_image.a","/usr/lib/liballegro_primitives.a","/usr/lib/liballegro_font.a","/usr/lib/liballegro_audio.a","/usr/lib/liballegro_acodec.a","/usr/lib/liballegro_color.a","/usr/lib/liballegro.a","/usr/lib/libSDL2.a","--export=main","--export=malloc","--export=free","--export=__wasm_call_ctors","-z","stack-size=2097152","-lhtml5"],Ye={c:{name:"c",compileTool:"clang",linkTool:"wasm-ld",compileArgv:({sourcePath:n,objectPath:e})=>["clang",...b,...Ne,...x,"-main-file-name",y(n),"-o",e,"-x","c",n],linkArgv:({objectPath:n,wasmPath:e})=>["wasm-ld",n,"-o",e,...de,...$e]},cpp:{name:"cpp",compileTool:"clang",linkTool:"wasm-ld",compileArgv:({sourcePath:n,objectPath:e})=>["clang",...b,...A,...x,...k,"-main-file-name",y(n),"-o",e,"-x","c++",n],linkArgv:({objectPath:n,wasmPath:e})=>["wasm-ld",n,"-o",e,...de,...We]},sdl:{name:"sdl",compileTool:"clang",linkTool:"wasm-ld",compileArgv:({sourcePath:n,objectPath:e})=>["clang",...b,...A,...je,...x,...k,"-main-file-name",y(n),"-o",e,"-x","c++",n],linkArgv:({objectPath:n,wasmPath:e})=>["wasm-ld",n,"-o",e,...Ve]},raylib:{name:"raylib",compileTool:"clang",linkTool:"wasm-ld",compileArgv:({sourcePath:n,objectPath:e})=>["clang",...b,...A,...He,...x,...k,"-main-file-name",y(n),"-o",e,"-x","c++",n],linkArgv:({objectPath:n,wasmPath:e})=>["wasm-ld",n,"-o",e,...qe]},allegro:{name:"allegro",compileTool:"clang",linkTool:"wasm-ld",compileArgv:({sourcePath:n,objectPath:e})=>["clang",...b,...A,...ze,...x,...k,"-main-file-name",y(n),"-o",e,"-x","c++",n],linkArgv:({objectPath:n,wasmPath:e})=>["wasm-ld",n,"-o",e,...Xe]}};function y(n){let e=n.lastIndexOf("/");return e<0?n:n.slice(e+1)}U();var Ke="https://cdn.jsdelivr.net/npm/emception/cdn/manifest.json";async function ue(n={}){let e=n.manifestUrl??Ke;if((n.tty??(n.container?"xterm":"none"))==="xterm"){if(!n.container)throw new Error("createEmception: tty: 'xterm' requires a `container` (HTMLElement or Terminal). Pass `tty: 'none'` for headless mode.");let{client:c}=await N(e,n.container);return pe(c)}let t=new w({onStdout:n.onStdout,onStderr:n.onStderr}),o=new Worker(new URL("./worker-entry.js",import.meta.url),{type:"module",name:"emception-toolchain-headless"}),i=new _(o,t),s=new URL(e,self.location.href).href;return await i.boot(s),pe(i)}function pe(n){let e=new TextEncoder,r=t=>typeof t=="string"?e.encode(t):t;return{run:(t,o,i)=>n.run(t,[...o],i??{}),readFile:t=>n.getFile(t),writeFile:(t,o)=>n.writeFile(t,r(o)),listDir:t=>n.listDir(t),resetVfs:()=>n.resetVfs(),dispose:()=>n.terminate()}}export{Ye as BROWSER_BUILD_PRESETS,ue as createEmception};
