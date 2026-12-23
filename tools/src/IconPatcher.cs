// IconPatcher: replaces every icon group in a Windows .exe with the images of an .ico file.
// Usage: IconPatcher.exe target.exe icon.ico [groupId=other.ico ...]
// Groups named by number get their own picture, all others get icon.ico.
using System;
using System.Collections.Generic;
using System.IO;
using System.Runtime.InteropServices;

static class IconPatcher
{
    const uint LOAD_LIBRARY_AS_DATAFILE = 0x2;
    static readonly IntPtr RT_ICON = (IntPtr)3;
    static readonly IntPtr RT_GROUP_ICON = (IntPtr)14;

    delegate bool EnumNamesProc(IntPtr hModule, IntPtr type, IntPtr name, IntPtr param);
    delegate bool EnumLangsProc(IntPtr hModule, IntPtr type, IntPtr name, ushort lang, IntPtr param);

    [DllImport("kernel32.dll", CharSet = CharSet.Unicode, SetLastError = true)]
    static extern IntPtr LoadLibraryEx(string file, IntPtr h, uint flags);
    [DllImport("kernel32.dll")] static extern bool FreeLibrary(IntPtr h);
    [DllImport("kernel32.dll", SetLastError = true)]
    static extern bool EnumResourceNames(IntPtr h, IntPtr type, EnumNamesProc cb, IntPtr p);
    [DllImport("kernel32.dll", SetLastError = true)]
    static extern bool EnumResourceLanguages(IntPtr h, IntPtr type, IntPtr name, EnumLangsProc cb, IntPtr p);
    [DllImport("kernel32.dll", CharSet = CharSet.Unicode, SetLastError = true)]
    static extern IntPtr BeginUpdateResource(string file, bool deleteExisting);
    [DllImport("kernel32.dll", SetLastError = true)]
    static extern bool UpdateResource(IntPtr h, IntPtr type, IntPtr name, ushort lang, byte[] data, uint size);
    [DllImport("kernel32.dll", SetLastError = true)]
    static extern bool EndUpdateResource(IntPtr h, bool discard);

    class Img { public byte W, H, Colors; public ushort Planes, Bits; public byte[] Data; }

    static bool IsIntId(IntPtr p) { return ((ulong)p.ToInt64()) >> 16 == 0; }

    static List<Img> ReadIcon(string file)
    {
        byte[] ico = File.ReadAllBytes(file);
        var imgs = new List<Img>();
        int count = BitConverter.ToUInt16(ico, 4);
        for (int i = 0; i < count; i++)
        {
            int p = 6 + i * 16;
            var im = new Img { W = ico[p], H = ico[p + 1], Colors = ico[p + 2], Planes = BitConverter.ToUInt16(ico, p + 4), Bits = BitConverter.ToUInt16(ico, p + 6) };
            int len = BitConverter.ToInt32(ico, p + 8), off = BitConverter.ToInt32(ico, p + 12);
            im.Data = new byte[len];
            Array.Copy(ico, off, im.Data, 0, len);
            imgs.Add(im);
        }
        return imgs;
    }

    static int Main(string[] args)
    {
        if (args.Length < 2) { Console.Error.WriteLine("usage: IconPatcher target.exe icon.ico [groupId=other.ico ...]"); return 2; }
        string exe = Path.GetFullPath(args[0]);
        List<Img> standard = ReadIcon(args[1]);
        var special = new Dictionary<long, List<Img>>();
        for (int i = 2; i < args.Length; i++)
        {
            int eq = args[i].IndexOf('=');
            special[long.Parse(args[i].Substring(0, eq))] = ReadIcon(args[i].Substring(eq + 1));
        }

        // Find existing icon groups (name + language) before opening for update
        var groups = new List<KeyValuePair<IntPtr, ushort>>();
        IntPtr lib = LoadLibraryEx(exe, IntPtr.Zero, LOAD_LIBRARY_AS_DATAFILE);
        if (lib == IntPtr.Zero) { Console.Error.WriteLine("cannot open " + exe); return 3; }
        EnumResourceNames(lib, RT_GROUP_ICON, (h, t, n, pr) =>
        {
            IntPtr key = IsIntId(n) ? n : Marshal.StringToHGlobalUni(Marshal.PtrToStringUni(n));
            EnumResourceLanguages(h, t, n, (h2, t2, n2, lang, pr2) => { groups.Add(new KeyValuePair<IntPtr, ushort>(key, lang)); return true; }, IntPtr.Zero);
            return true;
        }, IntPtr.Zero);
        FreeLibrary(lib);
        if (groups.Count == 0) groups.Add(new KeyValuePair<IntPtr, ushort>((IntPtr)1, 1033));

        IntPtr upd = BeginUpdateResource(exe, false);
        if (upd == IntPtr.Zero) { Console.Error.WriteLine("BeginUpdateResource failed: " + Marshal.GetLastWin32Error()); return 4; }

        ushort nextId = 2000;
        int found = 0;
        foreach (var g in groups)
        {
            List<Img> imgs = standard;
            if (IsIntId(g.Key) && special.ContainsKey(g.Key.ToInt64())) { imgs = special[g.Key.ToInt64()]; found++; }
            var dir = new MemoryStream();
            var bw = new BinaryWriter(dir);
            bw.Write((ushort)0); bw.Write((ushort)1); bw.Write((ushort)imgs.Count);
            var ids = new List<ushort>();
            foreach (var im in imgs)
            {
                ushort id = nextId++;
                ids.Add(id);
                if (!UpdateResource(upd, RT_ICON, (IntPtr)id, g.Value, im.Data, (uint)im.Data.Length)) { EndUpdateResource(upd, true); Console.Error.WriteLine("icon write failed"); return 5; }
                bw.Write(im.W); bw.Write(im.H); bw.Write(im.Colors); bw.Write((byte)0);
                bw.Write(im.Planes); bw.Write(im.Bits); bw.Write((uint)im.Data.Length); bw.Write(id);
            }
            bw.Flush();
            byte[] grp = dir.ToArray();
            if (!UpdateResource(upd, RT_GROUP_ICON, g.Key, g.Value, grp, (uint)grp.Length)) { EndUpdateResource(upd, true); Console.Error.WriteLine("group write failed"); return 6; }
        }
        if (found < special.Count) { EndUpdateResource(upd, true); Console.Error.WriteLine("only " + found + " of " + special.Count + " numbered icon groups exist in this Firefox version"); return 8; }
        if (!EndUpdateResource(upd, false)) { Console.Error.WriteLine("EndUpdateResource failed: " + Marshal.GetLastWin32Error()); return 7; }
        Console.WriteLine("Patched " + groups.Count + " icon group(s) in " + Path.GetFileName(exe));
        return 0;
    }
}
