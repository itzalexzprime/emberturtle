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
            sb.Append("-profile \"").Append(profile).Append('"');
            foreach (string a in args) sb.Append(' ').Append(Quote(a));

            var psi = new ProcessStartInfo(core, sb.ToString());
            psi.WorkingDirectory = Path.Combine(here, "app");
            psi.UseShellExecute = false;
            Process.Start(psi);
            return 0;
        }
        catch (Exception ex)
        {
            MessageBox.Show("EmberTurtle could not start.\n\n" + ex.Message, "EmberTurtle", MessageBoxButtons.OK, MessageBoxIcon.Error);
            return 1;
        }
    }

    static string Quote(string a)
    {
        if (a.Length > 0 && a.IndexOfAny(new[] { ' ', '\t', '"' }) < 0) return a;
        return "\"" + a.Replace("\"", "\\\"") + "\"";
    }
}
