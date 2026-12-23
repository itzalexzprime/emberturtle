// EmberTurtle launcher: starts the browser core with a per-user profile.
using System;
using System.Diagnostics;
using System.IO;
using System.Text;
using System.Windows.Forms;

static class Launcher
{
    [STAThread]
    static int Main(string[] args)
    {
        try
        {
            string here = AppDomain.CurrentDomain.BaseDirectory;
            string core = Path.Combine(here, "app", "emberturtle-core.exe");
            if (!File.Exists(core))
            {
                MessageBox.Show("EmberTurtle is damaged: " + core + " is missing. Run the installer again.", "EmberTurtle", MessageBoxButtons.OK, MessageBoxIcon.Error);
                return 1;
            }

            string data = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ApplicationData), "EmberTurtle");
            string profile = Environment.GetEnvironmentVariable("EMBERTURTLE_PROFILE");
            if (string.IsNullOrEmpty(profile)) profile = Path.Combine(data, "Profile");
            Directory.CreateDirectory(profile);

            // Keep the theme files up to date on every start (user settings are untouched)
            string skelChrome = Path.Combine(here, "skeleton", "chrome");
            string chrome = Path.Combine(profile, "chrome");
            if (Directory.Exists(skelChrome))
            {
                Directory.CreateDirectory(chrome);
                foreach (string f in Directory.GetFiles(skelChrome))
                    File.Copy(f, Path.Combine(chrome, Path.GetFileName(f)), true);
            }

            var sb = new StringBuilder();
            sb.Append("-profile ").Append(Quote(profile));
            // Two EmberTurtle versions can share one Firefox build. The browser would then keep showing its cached
            // copy of the old built-in pages, so it is told to drop that cache on the first start of a new version.
            string versionFile = Path.Combine(here, "VERSION"), seenFile = Path.Combine(profile, "emberturtle-version.txt");
            string version = ReadOrEmpty(versionFile), seen = ReadOrEmpty(seenFile);
            bool firstStart = version != seen;
            if (firstStart) sb.Append(" -purgecaches");
            foreach (string a in args) sb.Append(' ').Append(Quote(a));

            var psi = new ProcessStartInfo(core, sb.ToString());
            psi.WorkingDirectory = Path.Combine(here, "app");
            psi.UseShellExecute = false;
            Process.Start(psi);
            // The browser is already running here. If the note cannot be saved, the cache is dropped once more next time
            if (firstStart) try { File.WriteAllText(seenFile, version); } catch (IOException) { } catch (UnauthorizedAccessException) { }
            return 0;
        }
        catch (Exception ex)
        {
            MessageBox.Show("EmberTurtle could not start.\n\n" + ex.Message, "EmberTurtle", MessageBoxButtons.OK, MessageBoxIcon.Error);
            return 1;
        }
    }

    static string ReadOrEmpty(string file)
    {
        try { return File.Exists(file) ? File.ReadAllText(file).Trim() : ""; }
        catch (IOException) { return ""; }
        catch (UnauthorizedAccessException) { return ""; }
    }

    // Windows argument quoting: backslashes before a quote (or before the closing quote) are doubled,
    // so one argument can never break out and become extra browser options.
    static string Quote(string a)
    {
        if (a.Length > 0 && a.IndexOfAny(new[] { ' ', '\t', '\n', '\v', '"' }) < 0) return a;
        var sb = new StringBuilder("\"");
        int slashes = 0;
        foreach (char c in a)
        {
            if (c == '\\') { slashes++; continue; }
            sb.Append('\\', c == '"' ? slashes * 2 + 1 : slashes);
            slashes = 0;
            sb.Append(c);
        }
        return sb.Append('\\', slashes * 2).Append('"').ToString();
    }
}
